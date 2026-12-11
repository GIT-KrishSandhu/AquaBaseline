# Data & Method Attribution

## 1. Tethys Real Water Dataset
- **Title:** *The Tethys Dataset: Seven Years of Hourly Smart Water Metering and a Pipeline for Making It Usable*
- **Authors:** Dimitrios Amaxilatis, Ioannis Sarantakos, Georgios Mylonas, Ioannis Chatzigiannakis
- **Reference:** arXiv:2609.22358 (ISC2 2026 workshop); Zenodo release
- **Licence:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Notes:** 902,396 hourly readings across 24 anonymised non-residential buildings (15 Jan 2019 to 4 Aug 2026), ~60.6% raw availability, unknown hours preserved as null, no personal data, no headcount, and no ground-truth leak labels.
- **Stand-in Notice:** If `data/raw/tethys/` CSVs are not present at build time, `scripts/make_tethys_standin.py` generates a compact synthetic stand-in matching the Tethys schema and missingness profile, explicitly labelled **STAND-IN** in the UI and API.

## 2. Unslop Design & Code Cleaning Method
- **Author:** Damir Sokolovsky (`github.com/heydamir/unslop`)
- **Licence:** CC BY 4.0

## 3. Global Water Consumption Dataset (Historical Context Only)
- **Source:** Kaggle `cleaned_global_water_consumption.csv` (2000-2024, 500 rows). Used only in the Data Quality Checker and historical research notes, where it is disclosed as likely synthetic.
