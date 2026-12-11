# Deploying AquaBaseline on Vercel (M7)

## How the Unified Deployment Works
- **Frontend + Field PWA (`frontend/dist`):** `npm run build` compiles `frontend/` and `field/`, then copies `field/dist` into `frontend/dist/field`.
- **Meter Brief PDF (`frontend/public/docs/AquaBaseline_Meter_Brief.pdf`):** Copied into `frontend/dist/docs/AquaBaseline_Meter_Brief.pdf` and served with `Content-Type: application/pdf` and `Content-Disposition: inline` via `vercel.json` headers. The SPA rewrite uses `/((?!api/|field/|docs/|assets/).*)` so static PDFs and assets are never shadowed by `index.html`.
- **FastAPI Backend (`api/index.py`):** Uses root `requirements.txt` (`fastapi`, `pydantic`, `pandas`, `numpy`, `python-multipart`, `httpx`) without `scikit-learn` or `scipy` at runtime. Scoring uses pure-NumPy exported JSON decision trees in `backend/app/data/processed/model_artifacts/`.
- **Bundle Size:**
  - Clean `requirements.txt` `site-packages`: **151 MB**
  - `backend/app/data/processed/`: **5.0 MB**
  - `.vercelignore` and `vercel.json` `functions["api/index.py"].excludeFiles` exclude `data/raw/`, `deliverables/`, `docs/`, `scripts/`, `backend/tests/`, and `.agents/`.
- **Stateless Runtime:** `backend/app/real_data.py` reads committed JSON/CSV files from `backend/app/data/processed/` read-only; no runtime training or filesystem writes are needed for the main real-data flow.

## Local Production Simulation Results
Because `vercel` CLI was not installed in the build environment, we verified with:
1. A clean Python virtualenv installing only root `requirements.txt` + `fastapi.testclient.TestClient` against `api.index.app` (`/api/health`, `/api/real/buildings`, `/api/real/series`, `/api/real/events`, `/api/real/validation` -> all `200`).
2. `npm run build` + `uvicorn` + `vite preview` + `node scripts/smoke_prod.mjs` -> all 9 checks passed (`/`, `/learn`, `/buildings`, `/problems`, `/savings`, `/docs/AquaBaseline_Meter_Brief.pdf`, `/api/health`, `/api/real/buildings`, `/api/real/series`).

## Vercel Dashboard Settings
- **Framework Preset:** Vite (or Other; `vercel.json` overrides build & output)
- **Root Directory:** `./`
- **Build Command:** `npm run build`
- **Output Directory:** `frontend/dist`

## Post-Deploy Click Checklist
1. Open `/` (`Today`) and confirm buildings load with plain-language status badges.
2. Open `/buildings` and switch buildings and time ranges (`48 hours`, `7 days`, `30 days`).
3. Refresh `/buildings` directly in the browser to confirm deep-link routing works.
4. Click the Meter Guide PDF link in the footer (opens `/docs/AquaBaseline_Meter_Brief.pdf` in a new tab).
5. Open `/practice`, run a pretend leak, and verify the chart updates.
6. Open `/field` and confirm the worker PWA loads.
