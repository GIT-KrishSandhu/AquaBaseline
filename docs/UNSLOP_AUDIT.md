# Unslop Frontend Audit (Before State)

Method adapted from **unslop** by Damir Sokolovsky (`github.com/heydamir/unslop`, CC BY 4.0).
Reviewed against before-screenshots in `docs/unslop/before/` (1440px, 768px, 390px).

## Signs Found
1. **Home (`/`)**: Hero uses a multi-hue linear gradient (`#E0F2FE -> #ECFEFF -> #DCFCE7`), decorative SVG circles behind text, and gradient-clipped text on `"Normal"`.
2. **Home (`/`)**: Repeated rounded-3xl card grids with identical padding and teal shadows (`0 8px 24px rgba(13,148,136,0.08)`), plus an `animate-pulse` status dot.
3. **Navigation**: 10 top-level links (`Home, Story, Research, Dashboard, Scenario Lab, Alerts, Data Quality, Impact, Validation, About`) crowd the header and confuse non-technical users.
4. **Typography & Labels**: External Google Fonts request (`Plus Jakarta Sans` + `Inter`), heavy `font-extrabold` (800) headings, and uppercase tracked micro-labels (`text-[11px] uppercase tracking-wider`) on every card.
5. **Copy & Jargon**: Technical terms (`Isolation Forest`, `Anomaly score`, `Baseline`, `IQR`, `L/person/day`, `ESG`, `Scenario Lab`) appear directly on first-view screens without plain-language framing.
6. **Dashboard (`/dashboard`)**: Opens with a chart and 4 metric cards instead of answering "Is water use normal today, and what should we do?" in plain words first; includes `animate-pulse` dots on anomalies.
7. **Alerts (`/alerts`) & Impact (`/impact`)**: Tab-heavy layouts and nested cards inside cards; `animate-pulse` banner on low precision.
8. **Charts**: Default library legend styling; missing explicit "usual range" signature motif across all views.
