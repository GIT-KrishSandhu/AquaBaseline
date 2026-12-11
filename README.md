# AquaBaseline

AquaBaseline watches building water meters and flags unusual water use early so college maintenance teams can fix leaks sooner.

Built by Krish Sandhu (KIET Group of Institutions, 1M1B Green Skills and Applied AI for Climate Action capstone).

## What is in this repository

- `frontend/` - The main React + Vite + Tailwind web app (plain-language flow: `Today`, `Buildings`, `Problems and fixes`, `Savings and impact`, `Learn`, plus `Practice` and `Check my data`).
- `field/` - The mobile-first worker PWA (`/field`) for maintenance staff to log checks and close work orders.
- `backend/` - FastAPI API (`app/main.py`, `app/real_data.py`, `app/field_routes.py`) running statelessly on Vercel or locally.
- `api/` - Vercel serverless entry point (`api/index.py`).
- `scripts/` - Data preparation (`prepare_tethys.py`), validation (`run_validation_real.py`), jargon check (`check_jargon.mjs`), and production smoke test (`smoke_prod.mjs`).
- `data/processed/` and `backend/app/data/processed/` - Prepared hourly water-use data, usual-level curves, and exported tree models.

## Honest data note

- **Stand-in / real schema data:** The 6 campus-linked buildings currently run on a clearly labelled Tethys-schema stand-in dataset (`is_standin: true`) because the upstream Zenodo CSV files were not downloadable during this build. Swap in the real CSVs at any time with `scripts/prepare_tethys.py` (see `docs/STUDENT_MUST_DO.md`).
- **Unusual use is not a confirmed leak:** Flagged events mean water ran much higher than usual for that hour of the week. Staff still need to inspect the building.
- **Practice mode:** The pretend leak page (`Practice`) is clearly labelled as a simulated fault for demonstration only.
- **Not yet field-tested:** AquaBaseline has not yet been connected to physical water meters at KIET or tested by a live facilities team.

## Run locally

```bash
# 1. Install dependencies (one-time)
npm run setup

# 2. Start backend (port 8000), frontend (5173), and field PWA (5174)
npm run dev
```

## Run tests and production builds

```bash
npm run test
npm run build
```

## Credits

- **Tethys dataset schema and pipeline:** Amaxilatis et al., licensed under CC BY 4.0.
- **Unslop design method:** Damir Sokolovsky (`unslop`), licensed under CC BY 4.0.
