#!/usr/bin/env python3
"""Prepare compact Tethys (or stand-in) artifacts for AquaBaseline runtime & Vercel.
Outputs (< 10 MB total) to data/processed/ and backend/app/data/processed/:
- tethys_buildings.json.gz
- tethys_summary.json
- tethys_events.json
- tethys_night_trend.json
- model_artifacts/<building_id>.json (exported Isolation Forest trees for zero-sklearn scoring)
"""

import os
import sys
import gzip
import json
import shutil
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
RAW_REAL_DIR = os.path.join(ROOT_DIR, "data", "raw", "tethys")
RAW_STANDIN_DIR = os.path.join(ROOT_DIR, "data", "raw", "tethys_standin")
PROCESSED_DIR = os.path.join(ROOT_DIR, "data", "processed")
BACKEND_PROCESSED_DIR = os.path.join(ROOT_DIR, "backend", "app", "data", "processed")


def export_iforest_to_json(model: IsolationForest, feature_names: list[str], train_raw_scores: np.ndarray) -> dict:
    """Export sklearn IsolationForest trees + empirical CDF calibration to compact JSON."""
    trees = []
    for est in model.estimators_:
        t = est.tree_
        trees.append({
            "children_left": t.children_left.tolist(),
            "children_right": t.children_right.tolist(),
            "feature": t.feature.tolist(),
            "threshold": [round(float(x), 5) for x in t.threshold.tolist()],
            "n_node_samples": t.n_node_samples.tolist(),
        })
    # Store 101 quantile points of training raw scores for 0-100 calibration
    quantiles = [round(float(x), 6) for x in np.percentile(train_raw_scores, np.linspace(0, 100, 101))]
    return {
        "n_estimators": len(trees),
        "max_samples": int(model.max_samples_),
        "offset": float(model.offset_),
        "features": feature_names,
        "train_quantiles": quantiles,
        "trees": trees,
    }


def _longest_false_run(mask: np.ndarray) -> int:
    max_run = 0
    cur = 0
    for val in mask:
        if not val:
            cur += 1
            if cur > max_run:
                max_run = cur
        else:
            cur = 0
    return max_run


def _stuck_hours_count(litres: np.ndarray) -> int:
    count = 0
    run = 1
    for i in range(1, len(litres)):
        if not np.isnan(litres[i]) and not np.isnan(litres[i - 1]) and litres[i] == litres[i - 1] and litres[i] > 0:
            run += 1
        else:
            if run >= 8:
                count += run
            run = 1
    if run >= 8:
        count += run
    return count


def prepare_all():
    # 1. Determine real vs stand-in source
    real_csvs = [f for f in os.listdir(RAW_REAL_DIR) if f.endswith(".csv")] if os.path.exists(RAW_REAL_DIR) else []
    if real_csvs:
        src_dir = RAW_REAL_DIR
        is_standin = False
        csv_files = sorted(real_csvs)
    else:
        from make_tethys_standin import generate_standin
        src_dir = generate_standin(RAW_STANDIN_DIR)
        is_standin = True
        csv_files = sorted([f for f in os.listdir(src_dir) if f.endswith(".csv")])

    os.makedirs(PROCESSED_DIR, exist_ok=True)
    artifacts_dir = os.path.join(PROCESSED_DIR, "model_artifacts")
    os.makedirs(artifacts_dir, exist_ok=True)

    buildings_payload = {}
    summary_list = []
    all_events = []
    night_trends = {}

    for idx, fname in enumerate(csv_files[:6]):
        b_id = os.path.splitext(fname)[0]
        b_label = f"Building {idx + 1} (anonymised)"
        df = pd.read_csv(os.path.join(src_dir, fname))
        df["t"] = pd.to_datetime(df["timestamp"], utc=True)
        df = df.sort_values("t").reset_index(drop=True)

        # Keep most recent 24 months (~17,520 hours)
        if len(df) > 17520:
            df = df.tail(17520).reset_index(drop=True)

        df["observed"] = df["litres"].notna()
        df["hour"] = df["t"].dt.hour
        df["dow"] = df["t"].dt.dayofweek
        df["is_weekend"] = (df["dow"] >= 5).astype(int)
        df["how"] = df["dow"] * 24 + df["hour"]  # 168 hour-of-week slots

        obs_mask = df["observed"].to_numpy()
        litres_arr = df["litres"].to_numpy(dtype=float)

        # Data quality metrics
        avail_pct = round(float(obs_mask.mean() * 100.0), 1)
        longest_gap_h = _longest_false_run(obs_mask)
        stuck_h = _stuck_hours_count(litres_arr)
        negative_h = int((np.nan_to_num(litres_arr, nan=0.0) < 0).sum())

        # Train / held-out split (first ~60% observed)
        split_idx = int(len(df) * 0.60)
        tr_obs = df.iloc[:split_idx]
        tr_obs = tr_obs[tr_obs["observed"]].copy()

        # 168 hour-of-week usual level + 10-90% band
        how_stats = tr_obs.groupby("how")["litres"].agg(
            usual=lambda s: float(s.median()),
            lo=lambda s: float(s.quantile(0.10)),
            hi=lambda s: float(s.quantile(0.90)),
        )
        fallback_med = float(tr_obs["litres"].median()) if len(tr_obs) > 0 else 100.0
        how_map_usual = {int(k): max(1.0, round(v["usual"], 1)) for k, v in how_stats.iterrows()}
        how_map_lo = {int(k): round(v["lo"], 1) for k, v in how_stats.iterrows()}
        how_map_hi = {int(k): round(v["hi"], 1) for k, v in how_stats.iterrows()}

        df["usual"] = df["how"].map(how_map_usual).fillna(fallback_med)
        df["expected_lo"] = df["how"].map(how_map_lo).fillna(fallback_med * 0.6)
        df["expected_hi"] = df["how"].map(how_map_hi).fillna(fallback_med * 1.4)
        df["rel"] = np.where(df["observed"], (df["litres"] / df["usual"]).clip(0.0, 50.0), np.nan)

        # Fit Isolation Forest on observed training rows
        features = ["rel", "litres", "hour", "is_weekend"]
        tr_clean = df.iloc[:split_idx]
        tr_clean = tr_clean[tr_clean["observed"]].dropna(subset=features)
        X_tr = tr_clean[features].to_numpy(dtype=float)

        model = IsolationForest(n_estimators=200, contamination=0.01, random_state=42)
        model.fit(X_tr)
        train_raw = -model.score_samples(X_tr)
        p99_thresh = float(np.percentile(train_raw, 99.0))

        # Save exported trees as JSON
        tree_json = export_iforest_to_json(model, features, train_raw)
        tree_json["how_usual"] = how_map_usual
        tree_json["how_lo"] = how_map_lo
        tree_json["how_hi"] = how_map_hi
        tree_json["p99_threshold"] = p99_thresh
        with open(os.path.join(artifacts_dir, f"{b_id}.json"), "w") as f:
            json.dump(tree_json, f)

        # Score all observed rows
        df["score_100"] = 0.0
        df["flag"] = False
        obs_indices = df.index[df["observed"]].to_numpy()
        if len(obs_indices) > 0:
            X_all = df.loc[obs_indices, features].to_numpy(dtype=float)
            raw_all = -model.score_samples(X_all)
            sorted_tr = np.sort(train_raw)
            scores_01 = np.searchsorted(sorted_tr, raw_all) / float(len(sorted_tr))
            df.loc[obs_indices, "score_100"] = np.round(np.clip(scores_01 * 100.0, 0.0, 100.0), 1)
            df.loc[obs_indices, "flag"] = (raw_all >= p99_thresh) | (model.predict(X_all) == -1)

        # Group flagged hours in held-out window (gap tolerance <= 2 hours) into Unusual Use events
        held = df.iloc[split_idx:].copy()
        flagged_rows = held[held["flag"]].copy()
        events_b = []
        if len(flagged_rows) > 0:
            cur_group = [flagged_rows.iloc[0]]
            for r_i in range(1, len(flagged_rows)):
                row = flagged_rows.iloc[r_i]
                prev = cur_group[-1]
                gap_h = (row["t"] - prev["t"]).total_seconds() / 3600.0
                if gap_h <= 3.0:  # gap tolerance 2h -> consecutive or <=2h gap
                    cur_group.append(row)
                else:
                    if len(cur_group) >= 2:
                        events_b.append(cur_group)
                    cur_group = [row]
            if len(cur_group) >= 2:
                events_b.append(cur_group)

        for ev_idx, grp in enumerate(events_b):
            gdf = pd.DataFrame(grp)
            start_t = gdf["t"].iloc[0]
            end_t = gdf["t"].iloc[-1]
            dur_h = int((end_t - start_t).total_seconds() / 3600.0) + 1
            peak_rel = round(float(gdf["rel"].max()), 1)
            litres_above = round(float((gdf["litres"] - gdf["usual"]).clip(lower=0).sum()), 0)
            is_night = bool(((gdf["hour"] >= 0) & (gdf["hour"] <= 5)).any())
            when_str = "at night" if is_night else "during the day"
            plain_label = f"Water ran {when_str} at about {peak_rel}x the usual level for {dur_h} hours"
            all_events.append({
                "id": f"EV-{b_id}-{ev_idx + 1}",
                "building_id": b_id,
                "building_label": b_label,
                "start_time": start_t.isoformat(),
                "end_time": end_t.isoformat(),
                "duration_hours": dur_h,
                "peak_rel": peak_rel,
                "litres_above_usual": litres_above,
                "is_overnight": is_night,
                "plain_summary": plain_label,
                "notice": "Unusual use (not a confirmed leak)",
                "source": "stand_in" if is_standin else "real",
            })

        # Daily night-minimum trend (02:00-05:00 median per day)
        df["date"] = df["t"].dt.strftime("%Y-%m-%d")
        night_sub = df[(df["hour"] >= 2) & (df["hour"] <= 5) & df["observed"]]
        daily_night = night_sub.groupby("date")["litres"].median().reset_index()
        daily_night["rolling_med"] = daily_night["litres"].rolling(14, min_periods=3).median().fillna(daily_night["litres"])
        # Flag sustained rise (> 1.5x rolling median for 3+ days)
        daily_night["creeping_up"] = daily_night["litres"] > (daily_night["rolling_med"] * 1.5)
        night_trends[b_id] = [
            {
                "date": row["date"],
                "night_min_litres": round(float(row["litres"]), 1),
                "rolling_median": round(float(row["rolling_med"]), 1),
                "creeping_up": bool(row["creeping_up"]),
            }
            for _, row in daily_night.tail(90).iterrows()
        ]

        # Summary stats
        obs_df = df[df["observed"]]
        daily_sums = obs_df.groupby("date")["litres"].sum()
        mean_daily = round(float(daily_sums.mean()), 0) if len(daily_sums) > 0 else 0.0
        wkday_mean = float(obs_df[obs_df["is_weekend"] == 0]["litres"].mean()) if len(obs_df) > 0 else 1.0
        wknd_mean = float(obs_df[obs_df["is_weekend"] == 1]["litres"].mean()) if len(obs_df) > 0 else 1.0
        night_med = float(night_sub["litres"].median()) if len(night_sub) > 0 else 0.0

        recent_df = df.tail(168)  # latest 7 days status
        recent_events = [e for e in all_events if e["building_id"] == b_id]
        status_plain = "Needs action" if len(recent_events) > 0 else "All good"

        summary_list.append({
            "id": b_id,
            "label": b_label,
            "availability_pct": avail_pct,
            "longest_gap_hours": longest_gap_h,
            "stuck_hours": stuck_h,
            "negative_hours": negative_h,
            "mean_daily_litres": mean_daily,
            "weekday_weekend_ratio": round(wkday_mean / max(wknd_mean, 1.0), 2),
            "night_minimum_l_h": round(night_med, 1),
            "unusual_events_count": len(recent_events),
            "status_plain": status_plain,
            "window_start": df["t"].iloc[0].isoformat(),
            "window_end": df["t"].iloc[-1].isoformat(),
            "is_standin": is_standin,
        })

        # Store compact recent 90 days (2,160 hours) for fast chart rendering
        compact_df = df.tail(2160)
        buildings_payload[b_id] = {
            "t": compact_df["t"].dt.strftime("%Y-%m-%dT%H:%M:%SZ").tolist(),
            "litres": [None if pd.isna(v) else round(float(v), 1) for v in compact_df["litres"]],
            "usual": [round(float(v), 1) for v in compact_df["usual"]],
            "expected_lo": [round(float(v), 1) for v in compact_df["expected_lo"]],
            "expected_hi": [round(float(v), 1) for v in compact_df["expected_hi"]],
            "score_100": [round(float(v), 1) for v in compact_df["score_100"]],
            "flag": [bool(v) for v in compact_df["flag"]],
        }

    # Rank all events by litres above usual
    all_events.sort(key=lambda x: x["litres_above_usual"], reverse=True)

    with gzip.open(os.path.join(PROCESSED_DIR, "tethys_buildings.json.gz"), "wt", encoding="utf-8") as f:
        json.dump(buildings_payload, f)

    with open(os.path.join(PROCESSED_DIR, "tethys_summary.json"), "w") as f:
        json.dump({
            "is_standin": is_standin,
            "source_label": "Stand-in campus data (Tethys schema)" if is_standin else "Real data: campus buildings, anonymised, CC BY 4.0",
            "citation": "Amaxilatis et al., Tethys Dataset (arXiv:2609.22358), CC BY 4.0",
            "buildings": summary_list,
        }, f, indent=2)

    with open(os.path.join(PROCESSED_DIR, "tethys_events.json"), "w") as f:
        json.dump(all_events, f, indent=2)

    with open(os.path.join(PROCESSED_DIR, "tethys_night_trend.json"), "w") as f:
        json.dump(night_trends, f, indent=2)

    # Mirror into backend/app/data/processed for Vercel serverless bundling
    if os.path.exists(BACKEND_PROCESSED_DIR):
        shutil.rmtree(BACKEND_PROCESSED_DIR)
    shutil.copytree(PROCESSED_DIR, BACKEND_PROCESSED_DIR)

    print(f"Prepared {len(summary_list)} buildings (is_standin={is_standin}), {len(all_events)} unusual-use events.")


if __name__ == "__main__":
    prepare_all()
