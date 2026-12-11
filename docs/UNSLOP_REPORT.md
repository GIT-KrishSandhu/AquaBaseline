# Unslop Report (M5)

Design method adapted from Damir Sokolovsky's `unslop` skill (CC BY 4.0).

## Summary of Changes
1. **Typography and Scale:** Replaced generic CDN fonts with self-hosted `@fontsource/ibm-plex-sans` (400, 500, 600). Removed tabular-nums clutter and standardised a restrained scale with clear hierarchy.
2. **Restrained Palette and Contrast:** Moved from bright gradients and multiple accent hues to a calm slate-on-white surface palette (`#FFFFFF`, `#F8FAFC`, `#0F172A` ink, `#0D7A6E` primary teal accent) with >= 4.5:1 contrast on body text and badges.
3. **5-Item Navigation:** Consolidated 10 top-level routes into 5 plain-language links (`Today`, `Buildings`, `Problems and fixes`, `Savings and impact`, `Learn`) plus a compact role switcher and `Worker app` link.
4. **Plain-Language First View:** Removed technical jargon (`anomaly`, `Isolation Forest`, `IQR`, `ESG`, `SLA`, `L/person/day`, `Scenario Lab`) from first-view copy, verified automatically by `scripts/check_jargon.mjs`.
5. **No Decorative Slop:** Removed emojis, pulsing dots, unnecessary gradient backdrops, and multi-column KPI bloat on first view.

## Verification
- **Viewports captured:** `1440x900`, `768x1024`, and `390x844` across all 7 routes (`/` `Today`, `/buildings`, `/problems`, `/savings`, `/learn`, `/practice`, `/check-data`).
- **Before screenshots:** `docs/unslop/before/` (18 captures).
- **After screenshots:** `docs/unslop/after/` (21 captures).
- **Console / Page Errors:** `0` across all 7 routes.
- **360px Mobile Overflow Check:** `document.documentElement.scrollWidth <= window.innerWidth` passed on all 7 routes at `360x800`.
