# Changelog

## [2.2.0](https://github.com/eugmars825/cinema-preview-hk/compare/cinema-preview-hk-v2.1.0...cinema-preview-hk-v2.2.0) (2026-12-17)


### Features

* initial Cinema Preview HK spatial 3D PWA ([fa530c0](https://github.com/eugmars825/cinema-preview-hk/commit/fa530c0c20ada5c399ff5236cb192b78339675f1))

## [2.1.0] (2026-12-17) - Draft

### Features
- **i18n**: Add strict single-language `zh-HK` / `en` localization with persistent 1-click Top Rust Band switch (`EN` / `繁`), covering all 54 HK cinema venues, 39 districts, 11 circuits, 267 houses, 34 format specifications, and calibration options (`localStorage` key `hk-cinema-view-locale-v1`).
- **3D Viewfinder Immersion**: Full-bleed edge-to-edge `<Canvas>` inside the `#060606` stage with floating 42% black scrim overlays, subtle volumetric projector beam cone, warm screen bounce lighting, 3D front-viewer sightline guide, live drag-pan compass badge, and amber Eye-Level range highlight on the Row Scrubber.
- **Directory Blueprint**: Add proportional SVG screen-aspect architectural preview inside the Featured Cinema Card.

### Fixes & Accessibility (`/antislop` Mode 1)
- Isolate viewfinder overlay pointer events (`stopPropagation`) so trailing-rail and scrim controls respond reliably on first tap without dragging the 3D canvas.
- Centralize 100% of remaining gradients, canvas palette colors, Three.js lighting/materials, and control borders (`#78716C`, `>= 3.38:1`) in `src/theme/tokens.ts` and `src/theme/tokens.css`.
- Upgrade mobile buttons, sliders, and quick-action chips to `>= 40-44px` hit targets and keep `<h1>` present on CalibrationScreen.
- Fix `formatHallLabel` so format tags localize cleanly in `QuickSwitcherSheet` with zero mixed-language leaks.

### Deployment, Monitoring & Release Prep
- Add `vercel.json`, `deploy/Dockerfile`, `deploy/nginx.conf`, `deploy/skaffold.yaml`, `deploy/clouddeploy.yaml`, `deploy/ROLLOUT.md`.
- Add `deploy/prometheus.yml`, `deploy/alerts.yml`, `release-please-config.json`, `.release-please-manifest.json`, `.github/workflows/ci-release.yml`.
