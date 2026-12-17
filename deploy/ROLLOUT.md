# Deployment & Canary Rollout Runbook (Dry-Run Validated)

Prepared by **Zeph (NeonCrew Deployment Manager)** for **HK Cinema 3D View** (`v2.1.0`).

## 1. Pre-Deploy Verification (Dry-Run Only)
1. Confirm clean typecheck & production build:
   ```bash
   npm run typecheck
   npm run build
   ```
2. Validate Playwright QA suite against built preview (`0` console errors, `0` CJK/EN cross-language leaks, `0px` horizontal overflow):
   ```bash
   python tests/qa_verify.py
   ```
3. Validate Vercel / Nginx SPA routing & immutable `/assets/*` headers (`vercel.json`, `deploy/nginx.conf`).

## 2. Canary Rollout Sequence (Requires Explicit User Authorization)
- **Vercel Preview -> Production**:
  1. `vercel deploy` (preview URL smoke check on `/`, `/assets/*`, `EN` / `繁` toggle).
  2. Promote only after HTTP 200 rate = 100% and p95 latency < 300ms.
- **Cloud Run + Cloud Deploy (`asia-east2`)**:
  1. Dry-run manifest validation: `skaffold diagnose -f deploy/skaffold.yaml`
  2. Stage 1 (`canary` target): `10% -> 50%` traffic split (`clouddeploy.yaml`) with automated `/healthz` verification.
  3. Stage 2 (`production` target): manual approval gate (`requireApproval: true`) before promoting to `100%`.

## 3. Instant Rollback Checklist
- **Vercel**: Run `vercel rollback <previous-deployment-url>` from Vercel CLI or Dashboard.
- **Cloud Run / Cloud Deploy**: Shift 100% traffic back to prior revision (`gcloud run services update-traffic hk-cinema-view --region=asia-east2 --to-revisions=<PREV_REV>=100`) or `gcloud deploy delivery-pipelines rollback`.
