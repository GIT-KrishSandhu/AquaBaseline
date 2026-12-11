# Enhancement Changelog

## W1: Real Data & Tethys Schema Pipeline
- Added `data/tethys_schema.yaml`, `scripts/make_tethys_standin.py`, `scripts/prepare_tethys.py`, and `scripts/run_validation_real.py`.
- Generated 6 building profiles (`is_standin: true`, 17 unusual-use events, `5.0 MB` total processed artifacts) and exported JSON tree models for zero-`sklearn` Vercel inference.
- Added stateless `/api/real/*` endpoints in `backend/app/real_data.py` and unit tests in `backend/tests/test_real_data.py`.

## W2: Simplified Flow & Plain-Language UI
- Replaced the 10-page jargon-heavy navigation with 5 plain-language links (`Today`, `Buildings`, `Problems and fixes`, `Savings and impact`, `Learn`) plus `Practice` and `Check my data`.
- Added role-based welcome (`I run the college`, `I look after the buildings`, `I'm a student or just curious`), plain-language status badges (`All good`, `Keep an eye`, `Needs action`), savings calculator, glossary, and FAQ.
- Added `scripts/check_jargon.mjs` to enforce plain-language rules on first-view pages.

## W3: One-Page Meter Guide PDF
- Added `frontend/public/docs/AquaBaseline_Meter_Brief.pdf` served at `/docs/AquaBaseline_Meter_Brief.pdf` with inline PDF headers and non-shadowed routing in `vercel.json`.
- Linked from `Learn`, `Savings and impact`, and `Footer`.

## W4: Unslop Frontend & Repository Cleanup
- Applied the `unslop` design method (Damir Sokolovsky, CC BY 4.0): self-hosted `@fontsource/ibm-plex-sans`, calm slate/teal palette, zero emojis, before/after screenshots (`docs/unslop/before/`, `docs/unslop/after/`), and `docs/UNSLOP_REPORT.md`.
- Removed 10 legacy pages and 4 unused components (`docs/CLEANUP_LOG.md`), added `.env.example`, and rewrote `README.md`.

## W5: Vercel Deployment Hardening
- Hardened `vercel.json` (`headers`, `functions.excludeFiles`, non-shadowing SPA rewrite) and `.vercelignore`.
- Added `scripts/smoke_prod.mjs` and verified clean-venv + `vite preview` production simulation (`docs/DEPLOY_VERCEL.md`).
