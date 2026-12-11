# AquaBaseline Enhancement Plan (M0 - M8)

**Goal:** Simplify AquaBaseline for non-technical users, add the one-page Meter Guide PDF link, run the core pipeline on Tethys-schema hourly building data (using a clearly labelled stand-in until real CSVs are dropped in), unslop the UI and codebase, and harden Vercel deployment.

## Baseline Audit (M0)
- **App location:** `./aquabaseline/` (`frontend/` React 18 + Vite, `field/` React PWA, `backend/` FastAPI, `api/index.py` Vercel entrypoint).
- **Vercel setup:** Root `vercel.json` builds `frontend/` and `field/` into `frontend/dist` and `frontend/dist/field`, rewrites `/api/(.*)` to `/api/index.py`, and uses `NumpyIsolationForest` fallback in `backend/app/iforest.py` to stay under Vercel's lambda size limit.
- **Baseline tests & builds:** `npm run test` passed (`17/17` pytest tests, `frontend` build, `field` PWA build).
- **Tethys data check:** `arXiv:2609.22358` Zenodo CSVs could not be downloaded in this environment, so per W1 Step 1 we build `scripts/make_tethys_standin.py` + `scripts/prepare_tethys.py` + `data/tethys_schema.yaml` + `docs/STUDENT_MUST_DO.md` with clear **STAND-IN** labelling, ready to swap seamlessly when real CSVs are placed in `data/raw/tethys/`.

## Milestones
- **M0:** Baseline audit, before-screenshots (`docs/unslop/before/`), `ENHANCEMENT_PLAN.md`, `PROGRESS_ENHANCEMENT.md`.
- **M1 (W1):** Tethys schema, stand-in generator, `prepare_tethys.py` (6 diverse buildings, 168-hour-of-week baselines, exported Isolation Forest JSON trees, unusual-use events, night-flow trend), `run_validation_real.py` (injection tests + workload rate), `/api/real/*` stateless read-only routes, size guard test (< 15 MB).
- **M2 (W2):** Plain-language 5-item navigation (`Today`, `Buildings`, `Problems and fixes`, `Savings and impact`, `Learn`), 30-second role welcome, Practice mode, Glossary, "Why colleges need this" page with savings calculator & FAQ, banned-jargon unit test.
- **M3 (W3):** Copy `AquaBaseline_Meter_Brief.pdf` to `frontend/public/docs/`, link from Learn > Downloads, Savings > How to start, and Footer; configure `vercel.json` PDF headers & non-shadowing rewrite; fetch test.
- **M4 (W1+W2):** Wire `Today`, `Buildings`, and `Problems and fixes` to `/api/real/*` with explicit source badges ("Real data" / "Stand-in" / "Demo data") and localStorage-persisted user feedback/settings.
- **M5 (W4 Part A):** Unslop frontend using installed `.agents/skills/unslop` (`docs/UNSLOP_AUDIT.md`, `docs/UNSLOP_DIRECTION.md`, self-hosted `@fontsource` typography, restrained palette, signature usual-range band, after-screenshots in `docs/unslop/after/`, `docs/UNSLOP_REPORT.md`).
- **M6 (W4 Part B):** Repo cleanup (`docs/CLEANUP_LOG.md`), remove dead code/unused deps, ESLint/Prettier/ruff checks, plain-voice `README.md`.
- **M7 (W5):** Vercel hardening (`excludeFiles`, `.vercelignore`, stateless runtime, `scripts/smoke_prod.mjs`, clean-venv production simulation), `docs/DEPLOY_VERCEL.md`.
- **M8:** Final docs (`docs/MAINTENANCE.md`, `docs/CHANGELOG_ENHANCEMENTS.md`, `docs/STUDENT_MUST_DO.md`, `docs/MENTOR_QA.md`), final verification.
