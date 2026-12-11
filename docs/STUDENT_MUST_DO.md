# Student Must Do

These are the remaining real-world actions that require your hands or accounts:

1. **Swap in the real Tethys CSVs when Zenodo files are available:**
   - Download the Tethys hourly water-consumption CSVs (arXiv:2609.22358 / Zenodo, CC BY 4.0) into `data/raw/tethys/`.
   - Run the preparation and validation scripts:
     ```bash
     backend/.venv/bin/python scripts/prepare_tethys.py
     backend/.venv/bin/python scripts/run_validation_real.py
     ```
   - Verify tests and size guard (`< 15 MB`):
     ```bash
     npm run test
     ```
   - Commit the updated `data/processed/` and `backend/app/data/processed/` files.

2. **Push to GitHub and verify on Vercel:**
   - Push the `main` branch to GitHub (`git push origin main`).
   - Trigger or wait for the Vercel deployment, then walk through the post-deploy click checklist in `docs/DEPLOY_VERCEL.md` (including opening `/docs/AquaBaseline_Meter_Brief.pdf` in a new tab and refreshing `/buildings`).

3. **Test with non-technical users:**
   - Sit with 2-3 non-technical users (e.g., a parent, a non-CS student, or a campus staff member) without explaining the UI first.
   - Ask them to: (a) find which building needs attention today, (b) mark one event as fixed or a false alarm, and (c) open the Meter Guide PDF.
   - Note any confusing words or clicks so you can report real user-testing feedback honestly.

4. **Update your 1M1B demo video / voice-over (if required):**
   - Record your own 1-minute voice-over walking through the new plain-language `Today`, `Buildings`, `Problems and fixes`, `Savings and impact`, and `Learn` pages.
