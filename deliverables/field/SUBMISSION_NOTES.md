# AquaBaseline Field: Submission Notes & Verification

**Mode Used:** Mode A (Extended existing `aquabaseline/` repository with `backend/app/field/` and `field/` PWA, unified on Vercel at `/field/` and `/api/field/*`).

## 1. What is Real vs Simulated
- **Real in this demo:**
  - Full-stack FastAPI + SQLite work-order state machine (`new -> acknowledged -> en_route -> inspecting -> fixed_pending_verification -> verified | reopened`), HTTP 409 on illegal transitions, HTTP 422 on wrong-building QR scan.
  - Mode A integration: Worker outcomes write feedback directly to AquaBaseline's `alerts` table, updating live precision and ESG metrics.
  - IndexedDB (`idb`) offline action queue with client UUIDs and idempotent `/api/field/sync`.
  - Installable PWA manifest + Workbox service worker (`sw.js`), English & Hindi UI, Outdoor Mode, and Browser Notification API (when permitted).
- **Simulated / Demo-Only:**
  - All 15-minute water meter readings, night leaks, tank overflows, QR scans, and 6-hour post-fix verification checks use the seeded Python simulator.
  - Fictional personas (Ramesh, Anita, Vikram, Sunita) with demo persona switching (no real auth).
  - Telegram, WhatsApp, and SMS notification cards are labelled **Preview only**.
  - Hindi strings in `i18n_en_hi.json` were AI-drafted and should be reviewed by a native speaker.

## 2. Student Must Do List
- [ ] Review AI-drafted Hindi translations with a Hindi speaker before showing to real maintenance staff.
- [ ] Test the live Vercel `/field/` PWA on your own Android/iOS phone and try "Add to Home Screen".
- [ ] Show the demo to KIET facilities/plumbing staff to gather real usability feedback.
- [ ] Record your 60-second voice-over using `deliverables/field/demo_script_60s.md` if presenting the Field companion video.
- [ ] Keep all claims honest: clearly state this is a simulated-data prototype.
