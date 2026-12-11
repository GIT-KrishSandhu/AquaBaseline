#!/usr/bin/env python3
"""Run label-free real-data (or stand-in) validation via pretend-leak injection tests.
Outputs data/processed/validation_real.json and mirrors to backend/app/data/processed/.
"""

import os
import json
import gzip
import shutil
import datetime
import numpy as np
import pandas as pd

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PROCESSED_DIR = os.path.join(ROOT_DIR, "data", "processed")
BACKEND_PROCESSED_DIR = os.path.join(ROOT_DIR, "backend", "app", "data", "processed")


def score_with_exported_trees(tree_artifact: dict, X: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Fast pure-NumPy scorer for exported sklearn IsolationForest JSON trees."""
    n = X.shape[0]
    if n == 0:
        return np.array([]), np.array([], dtype=bool)
    max_samples = tree_artifact["max_samples"]
    c_n = 2.0 * (np.log(max_samples - 1.0) + 0.5772156649) - (2.0 * (max_samples - 1.0) / max_samples) if max_samples > 2 else 1.0
    total_depth = np.zeros(n, dtype=float)

    for tree in tree_artifact["trees"]:
        cl = tree["children_left"]
        cr = tree["children_right"]
        feat = tree["feature"]
        thresh = tree["threshold"]
        nsamp = tree["n_node_samples"]

        for i in range(n):
            node = 0
            depth = 0
            while cl[node] != -1:
                f = feat[node]
                if X[i, f] <= thresh[node]:
                    node = cl[node]
                else:
                    node = cr[node]
                depth += 1
            s = nsamp[node]
            c_leaf = (2.0 * (np.log(s - 1.0) + 0.5772156649) - (2.0 * (s - 1.0) / s)) if s > 2 else (1.0 if s == 2 else 0.0)
            total_depth[i] += depth + c_leaf

    mean_depth = total_depth / float(tree_artifact["n_estimators"])
    raw_scores = 2.0 ** (-mean_depth / c_n)  # higher = more anomalous (-score_samples)
    thresh_p99 = tree_artifact["p99_threshold"]
    flagged = raw_scores >= thresh_p99
    return raw_scores, flagged


def run_validation():
    with open(os.path.join(PROCESSED_DIR, "tethys_summary.json")) as f:
        summary = json.load(f)
    with gzip.open(os.path.join(PROCESSED_DIR, "tethys_buildings.json.gz"), "rt", encoding="utf-8") as f:
        buildings_data = json.load(f)
    with open(os.path.join(PROCESSED_DIR, "tethys_events.json")) as f:
        events = json.load(f)

    is_standin = summary["is_standin"]
    rng = np.random.default_rng(42)

    leak_sizes = [250, 500, 1000, 2000]
    by_size = {sz: {"caught": 0, "total": 0} for sz in leak_sizes}
    daily_rule_caught = {sz: 0 for sz in leak_sizes}
    flat_rule_caught = {sz: 0 for sz in leak_sizes}
    building_results = []

    for b in summary["buildings"]:
        b_id = b["id"]
        b_series = buildings_data[b_id]
        with open(os.path.join(PROCESSED_DIR, "model_artifacts", f"{b_id}.json")) as f:
            art = json.load(f)

        t_arr = pd.to_datetime(b_series["t"], utc=True)
        litres_orig = np.array([np.nan if v is None else float(v) for v in b_series["litres"]], dtype=float)
        usual_arr = np.array(b_series["usual"], dtype=float)
        hours = t_arr.hour.to_numpy()
        is_wknd = (t_arr.day_of_week >= 5).astype(float)

        # Untouched workload rate (events per month in recent 90 days)
        b_events = [e for e in events if e["building_id"] == b_id]
        workload_per_month = round(len(b_events) / 3.0, 2)

        # Daily-total IQR bound from observed days
        df_tmp = pd.DataFrame({"date": t_arr.strftime("%Y-%m-%d"), "litres": litres_orig}).dropna()
        daily_totals = df_tmp.groupby("date")["litres"].sum()
        q1, q3 = daily_totals.quantile([0.25, 0.75]) if len(daily_totals) > 3 else (0.0, 1e9)
        iqr_hi = float(q3 + 1.5 * (q3 - q1))
        flat_hi = float(np.nanpercentile(litres_orig, 99)) if np.any(~np.isnan(litres_orig)) else 1e9

        # Pick 5 quiet nights (02:00-04:00 observed) to inject pretend leaks
        candidate_starts = [
            i for i in range(24, len(hours) - 6)
            if hours[i] == 2 and not np.isnan(litres_orig[i]) and not np.isnan(litres_orig[i + 1]) and not b_series["flag"][i]
        ]
        chosen = rng.choice(candidate_starts, size=min(5, len(candidate_starts)), replace=False) if candidate_starts else []

        b_caught_1000 = 0
        for sz in leak_sizes:
            for start_i in chosen:
                # 6-hour window around the 2-hour night leak
                win = slice(max(0, start_i - 2), min(len(hours), start_i + 4))
                l_mod = litres_orig[win].copy()
                # Inject +sz L/hour at 02:00 and 03:00
                leak_pos = [start_i - max(0, start_i - 2), start_i + 1 - max(0, start_i - 2)]
                for lp in leak_pos:
                    if 0 <= lp < len(l_mod) and not np.isnan(l_mod[lp]):
                        l_mod[lp] += sz

                u_win = usual_arr[win]
                h_win = hours[win]
                w_win = is_wknd[win]
                valid = ~np.isnan(l_mod)
                X_win = np.column_stack([
                    np.clip(l_mod[valid] / np.maximum(u_win[valid], 1.0), 0.0, 50.0),
                    l_mod[valid],
                    h_win[valid],
                    w_win[valid],
                ])
                _, flg = score_with_exported_trees(art, X_win)
                # Event detected if 2+ consecutive hours flagged
                caught = bool(np.any(flg[:-1] & flg[1:])) if len(flg) >= 2 else False
                by_size[sz]["total"] += 1
                if caught:
                    by_size[sz]["caught"] += 1
                    if sz == 1000:
                        b_caught_1000 += 1

                # Daily-total IQR baseline comparison
                d_str = t_arr[start_i].strftime("%Y-%m-%d")
                if d_str in daily_totals.index and (daily_totals[d_str] + 2 * sz) > iqr_hi:
                    daily_rule_caught[sz] += 1
                # Flat threshold baseline comparison
                if np.any(l_mod[leak_pos] > flat_hi):
                    flat_rule_caught[sz] += 1

        building_results.append({
            "building_id": b_id,
            "building_label": b["label"],
            "availability_pct": b["availability_pct"],
            "events_per_month_workload": workload_per_month,
            "caught_1000_lh": b_caught_1000,
            "tested_nights": len(chosen),
        })

    sensitivity_table = []
    for sz in leak_sizes:
        tot = max(1, by_size[sz]["total"])
        sensitivity_table.append({
            "leak_l_per_hour": sz,
            "caught": by_size[sz]["caught"],
            "total": by_size[sz]["total"],
            "catch_pct": round((by_size[sz]["caught"] / tot) * 100.0, 1),
            "daily_iqr_catch_pct": round((daily_rule_caught[sz] / tot) * 100.0, 1),
            "flat_threshold_catch_pct": round((flat_rule_caught[sz] / tot) * 100.0, 1),
        })

    out = {
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "is_standin": is_standin,
        "honesty_note": "No confirmed leaks exist in this dataset, so we test by adding pretend leaks to quiet nights. Untouched-week alerts are reported as workload (events/building/month), not false positives.",
        "building_results": building_results,
        "sensitivity_by_leak_size": sensitivity_table,
    }

    out_path = os.path.join(PROCESSED_DIR, "validation_real.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    shutil.copy2(out_path, os.path.join(BACKEND_PROCESSED_DIR, "validation_real.json"))
    print("Saved real-data validation results:", out_path)
    for row in sensitivity_table:
        print(f"  +{row['leak_l_per_hour']} L/h: Model={row['catch_pct']}% | Daily-IQR={row['daily_iqr_catch_pct']}% | Flat={row['flat_threshold_catch_pct']}%")


if __name__ == "__main__":
    run_validation()
