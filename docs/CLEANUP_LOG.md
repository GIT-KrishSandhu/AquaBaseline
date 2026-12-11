# Repository Cleanup Log (M6)

## Removed Legacy Frontend Files
The 10 original jargon-heavy pages and 4 unused UI components were replaced by the 7 plain-language pages (`Today`, `Buildings`, `Problems`, `Savings`, `Learn`, `Practice`, `CheckData`) and 4 focused components (`Navbar`, `Footer`, `PlainStatusBadge`, `DataSourceBanner`).

Removed from `frontend/src/pages/`:
- `About.tsx`
- `Alerts.tsx`
- `Dashboard.tsx`
- `DataQuality.tsx`
- `Home.tsx`
- `Impact.tsx`
- `Research.tsx`
- `ScenarioLab.tsx`
- `Story.tsx`
- `Validation.tsx`

Removed from `frontend/src/components/`:
- `LoadingSkeleton.tsx`
- `MetricCard.tsx`
- `SimulatedDataChip.tsx`
- `StatusBadge.tsx`

## Added / Updated Hygiene Files
- Added `.env.example` documenting `VITE_API_BASE_URL` and `API_PROXY_TARGET`.
- Added `scripts/check_jargon.mjs` (wired into `npm run test`) to prevent technical jargon or emojis from creeping back into first-view pages.
- Rewrote `README.md` in plain English with clear honesty disclosures and CC BY 4.0 credits.
