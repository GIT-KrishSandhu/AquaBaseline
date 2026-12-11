#!/usr/bin/env python3
"""Generate Tethys-schema stand-in hourly CSVs when real Zenodo CSVs are not yet in data/raw/tethys/.
Strictly mimics Tethys properties: complete hourly grid, nulls preserved (~65-80% availability),
meter resolution steps (1/10/100 L), no headcount, no leak ground-truth labels.
"""

import os
import numpy as np
import pandas as pd

STANDIN_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "raw", "tethys_standin"))

BUILDINGS_META = [
    {"id": "bldg_1", "label": "Building 1 (anonymised)", "profile": "teaching", "base_l_h": 1800, "night_frac": 0.08, "wknd": 0.25, "avail": 0.78, "res": 10},
    {"id": "bldg_2", "label": "Building 2 (anonymised)", "profile": "lab",      "base_l_h": 1400, "night_frac": 0.22, "wknd": 0.45, "avail": 0.74, "res": 10},
    {"id": "bldg_3", "label": "Building 3 (anonymised)", "profile": "hospital", "base_l_h": 3200, "night_frac": 0.35, "wknd": 0.85, "avail": 0.82, "res": 100},
    {"id": "bldg_4", "label": "Building 4 (anonymised)", "profile": "library",  "base_l_h": 950,  "night_frac": 0.05, "wknd": 0.35, "avail": 0.71, "res": 1},
    {"id": "bldg_5", "label": "Building 5 (anonymised)", "profile": "admin",    "base_l_h": 1100, "night_frac": 0.06, "wknd": 0.15, "avail": 0.68, "res": 10},
    {"id": "bldg_6", "label": "Building 6 (anonymised)", "profile": "utility",  "base_l_h": 1600, "night_frac": 0.15, "wknd": 0.60, "avail": 0.76, "res": 10},
]


def generate_standin(out_dir: str = STANDIN_DIR, months: int = 24, seed: int = 2026) -> str:
    os.makedirs(out_dir, exist_ok=True)
    rng = np.random.default_rng(seed)
    end_dt = pd.Timestamp("2026-08-04 23:00:00", tz="UTC")
    periods = months * 30 * 24  # ~17,280 hours (24 months)
    idx = pd.date_range(end=end_dt, periods=periods, freq="h")

    for i, b in enumerate(BUILDINGS_META):
        hour = idx.hour.to_numpy()
        dow = idx.dayofweek.to_numpy()
        is_wknd = dow >= 5

        # Realistic diurnal curve
        day_bump = np.exp(-((hour - 11.5) / 3.5) ** 2) + 0.6 * np.exp(-((hour - 15.5) / 2.8) ** 2)
        shape = np.where((hour >= 1) & (hour < 6), b["night_frac"], b["night_frac"] + 0.9 * day_bump)
        wk_mult = np.where(is_wknd, b["wknd"], 1.0)
        noise = rng.normal(1.0, 0.14, size=periods)
        litres = np.clip(b["base_l_h"] * shape * wk_mult * noise, 0.0, None)

        # Add a few unlabelled real-world-style unusual events in the held-out 40% window
        split = int(periods * 0.62)
        if i in (0, 2, 4):
            # Overnight sustained high use (3-5 hours)
            ev_start = split + 400 + i * 250
            litres[ev_start : ev_start + 4] += b["base_l_h"] * 0.65
        if i in (1, 3):
            # Stuck identical reading stretch (10 hours)
            st = split + 900 + i * 180
            litres[st : st + 10] = float(b["res"] * 4)

        # Quantize to meter resolution (1, 10, or 100 L)
        res = b["res"]
        litres = np.round(litres / res) * res

        # Apply realistic multi-hour sensor outages (nulls, never filled)
        observed = np.ones(periods, dtype=bool)
        target_missing = 1.0 - b["avail"]
        cur_missing = 0.0
        while cur_missing < target_missing:
            pos = int(rng.integers(0, periods - 48))
            gap_len = int(rng.integers(2, 72))
            observed[pos : pos + gap_len] = False
            cur_missing = 1.0 - observed.mean()

        litres_out = np.where(observed, litres, np.nan)
        df = pd.DataFrame({
            "timestamp": idx.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "building_id": b["id"],
            "litres": litres_out,
        })
        df.to_csv(os.path.join(out_dir, f"{b['id']}.csv"), index=False)

    return out_dir


if __name__ == "__main__":
    p = generate_standin()
    print(f"Generated Tethys stand-in CSVs in: {p}")
