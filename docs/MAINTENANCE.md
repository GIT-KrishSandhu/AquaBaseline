# Maintenance Guide

## Updating Data or Models
- Offline training and data prep live in `scripts/prepare_tethys.py` and `scripts/run_validation_real.py`.
- Keep runtime artifacts under `backend/app/data/processed/` (currently `5.0 MB`) well below `15 MB` so Vercel serverless functions stay fast and under bundle limits.
- Never add `scikit-learn` or `scipy` to root `requirements.txt`. Runtime scoring uses exported JSON decision trees in `backend/app/real_data.py` with pure `numpy`.

## Plain-Language Guardrail
- `scripts/check_jargon.mjs` runs automatically during `npm run test` (`npm run test:copy`).
- It blocks technical jargon (`anomaly`, `Isolation Forest`, `IQR`, `ESG`, `SLA`, `L/person/day`, `Scenario Lab`) and emojis from appearing in first-view UI files outside `<details>` toggles.

## Keeping the Field PWA Working
- `field/` is built into `frontend/dist/field/` during `npm run build` and routed via `vercel.json` (`/field` and `/field/(.*)`).
- Always run `npm run test && npm run build` before pushing to GitHub.
