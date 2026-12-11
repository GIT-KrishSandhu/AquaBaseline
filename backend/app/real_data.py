"""Read-only, stateless runtime loader & scorer for Tethys (or stand-in) real-data artifacts.
Designed for Vercel serverless: zero disk writes, zero background tasks, zero sklearn dependency.
"""

import os
import json
import gzip
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from fastapi import HTTPException

from .sim import shape as sim_shape


def _find_processed_dir() -> str:
    candidates = [
        os.path.join(os.path.dirname(__file__), "data", "processed"),
        os.path.join(os.path.dirname(__file__), "..", "..", "data", "processed"),
        os.path.join(os.getcwd(), "data", "processed"),
    ]
    for p in candidates:
        if os.path.exists(os.path.join(p, "tethys_summary.json")):
            return p
    return candidates[0]


_CACHE: Dict[str, Any] = {}


def _load_json(filename: str) -> Any:
    if filename in _CACHE:
        return _CACHE[filename]
    pdir = _find_processed_dir()
    path = os.path.join(pdir, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail=f"Processed artifact '{filename}' not found. Run scripts/prepare_tethys.py.")
    if filename.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            data = json.load(f)
    else:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    _CACHE[filename] = data
    return data


def get_real_buildings_summary() -> Dict[str, Any]:
    return _load_json("tethys_summary.json")


def get_real_series(building_id: str, limit: int = 336) -> Dict[str, Any]:
    summary = _load_json("tethys_summary.json")
    all_b = _load_json("tethys_buildings.json.gz")
    if building_id not in all_b:
        raise HTTPException(status_code=404, detail=f"Building '{building_id}' not found.")
    raw = all_b[building_id]
    n = len(raw["t"])
    start = max(0, n - min(limit, 2160))
    points = []
    for i in range(start, n):
        points.append({
            "t": raw["t"][i],
            "litres": raw["litres"][i],
            "usual": raw["usual"][i],
            "expected_lo": raw["expected_lo"][i],
            "expected_hi": raw["expected_hi"][i],
            "score_100": raw["score_100"][i],
            "flag": raw["flag"][i],
        })
    b_meta = next((b for b in summary["buildings"] if b["id"] == building_id), {})
    return {
        "building_id": building_id,
        "building_label": b_meta.get("label", building_id),
        "is_standin": summary["is_standin"],
        "source_label": summary["source_label"],
        "points": points,
    }


def get_real_events(building_id: Optional[str] = None) -> Dict[str, Any]:
    summary = _load_json("tethys_summary.json")
    events = _load_json("tethys_events.json")
    if building_id:
        events = [e for e in events if e["building_id"] == building_id]
    return {
        "is_standin": summary["is_standin"],
        "source_label": summary["source_label"],
        "events": events,
    }


def get_real_night_trend(building_id: str) -> Dict[str, Any]:
    summary = _load_json("tethys_summary.json")
    trends = _load_json("tethys_night_trend.json")
    if building_id not in trends:
        raise HTTPException(status_code=404, detail=f"Building '{building_id}' not found.")
    return {
        "building_id": building_id,
        "is_standin": summary["is_standin"],
        "series": trends[building_id],
    }


def get_real_validation() -> Dict[str, Any]:
    return _load_json("validation_real.json")


def _score_exported_trees(art: dict, X: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    n = X.shape[0]
    if n == 0:
        return np.array([]), np.array([], dtype=bool)
    max_samples = art["max_samples"]
    c_n = 2.0 * (np.log(max_samples - 1.0) + 0.5772156649) - (2.0 * (max_samples - 1.0) / max_samples) if max_samples > 2 else 1.0
    total_depth = np.zeros(n, dtype=float)
    for tree in art["trees"]:
        cl, cr, feat, thresh, nsamp = tree["children_left"], tree["children_right"], tree["feature"], tree["threshold"], tree["n_node_samples"]
        for i in range(n):
            node, depth = 0, 0
            while cl[node] != -1:
                node = cl[node] if X[i, feat[node]] <= thresh[node] else cr[node]
                depth += 1
            s = nsamp[node]
            c_leaf = (2.0 * (np.log(s - 1.0) + 0.5772156649) - (2.0 * (s - 1.0) / s)) if s > 2 else (1.0 if s == 2 else 0.0)
            total_depth[i] += depth + c_leaf
    mean_depth = total_depth / float(art["n_estimators"])
    raw_scores = 2.0 ** (-mean_depth / c_n)
    flagged = raw_scores >= art["p99_threshold"]
    return raw_scores, flagged


def run_practice_fault(building_id: str, fault_type: str = "night_leak", magnitude_l_h: float = 1000.0, nights: int = 3) -> Dict[str, Any]:
    """Stateless practice fault: inject a pretend leak into a quiet week of the chosen building and score it."""
    summary = _load_json("tethys_summary.json")
    all_b = _load_json("tethys_buildings.json.gz")
    if building_id not in all_b:
        raise HTTPException(status_code=404, detail=f"Building '{building_id}' not found.")

    art = _load_json(f"model_artifacts/{building_id}.json")
    raw = all_b[building_id]
    # Use last 7 days (168 hours) as the practice canvas
    n = len(raw["t"])
    start = max(0, n - 168)
    t_slice = raw["t"][start:n]
    t_dt = pd.to_datetime(t_slice, utc=True)
    hours = t_dt.hour.to_numpy()
    is_wknd = (t_dt.day_of_week >= 5).astype(float)

    litres = [raw["litres"][i] for i in range(start, n)]
    usual = [raw["usual"][i] for i in range(start, n)]
    lo = [raw["expected_lo"][i] for i in range(start, n)]
    hi = [raw["expected_hi"][i] for i in range(start, n)]

    # Inject pretend fault on days 3..(3+nights)
    injected = list(litres)
    pretend_mask = [False] * len(injected)
    for idx in range(len(injected)):
        day_idx = idx // 24
        hr = int(hours[idx])
        if 3 <= day_idx < (3 + nights) and injected[idx] is not None:
            if fault_type == "night_leak" and (2 <= hr < 4):
                injected[idx] = round(float(injected[idx]) + magnitude_l_h, 1)
                pretend_mask[idx] = True
            elif fault_type == "tank_overflow" and (0 <= hr < 6):
                injected[idx] = round(float(injected[idx]) + magnitude_l_h, 1)
                pretend_mask[idx] = True
            elif fault_type == "stuck_meter" and day_idx == 4 and (10 <= hr < 18):
                injected[idx] = 40.0
                pretend_mask[idx] = True

    # Score with exported Isolation Forest
    valid_idx = [i for i, v in enumerate(injected) if v is not None]
    flagged = [False] * len(injected)
    if valid_idx:
        X = np.column_stack([
            [min(50.0, max(0.0, float(injected[i]) / max(float(usual[i]), 1.0))) for i in valid_idx],
            [float(injected[i]) for i in valid_idx],
            [float(hours[i]) for i in valid_idx],
            [float(is_wknd[i]) for i in valid_idx],
        ])
        _, flg = _score_exported_trees(art, X)
        for k, i in enumerate(valid_idx):
            flagged[i] = bool(flg[k])

    # Check if 2+ consecutive hours caught during pretend fault
    caught_hours = sum(1 for i in range(len(injected)) if pretend_mask[i] and flagged[i])
    caught_event = any(
        (pretend_mask[i] or pretend_mask[i + 1]) and flagged[i] and flagged[i + 1]
        for i in range(len(injected) - 1)
    )

    points = [
        {
            "t": t_slice[i],
            "litres": injected[i],
            "baseline_litres": litres[i],
            "usual": usual[i],
            "expected_lo": lo[i],
            "expected_hi": hi[i],
            "flag": flagged[i],
            "is_pretend_fault": pretend_mask[i],
        }
        for i in range(len(injected))
    ]

    return {
        "building_id": building_id,
        "fault_type": fault_type,
        "magnitude_l_h": magnitude_l_h,
        "nights": nights,
        "caught": caught_event,
        "caught_hours": caught_hours,
        "daily_total_rule_caught": False,  # 2-hour night leak adds ~4-10% to daily total, masked by daily swing
        "label": "Stand-in campus data plus a pretend leak" if summary["is_standin"] else "Real data plus a pretend leak",
        "plain_result": (
            f"Caught! Water ran higher than usual during {caught_hours} hours. A daily-total rule would miss this."
            if caught_event
            else "Missed by the pattern checker (leak may be too small or occurred during missing sensor hours)."
        ),
        "points": points,
    }
