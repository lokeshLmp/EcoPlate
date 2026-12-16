# GitHub Pages Deployment Guide

EcoPlate is configured to deploy as a static repository site at:

`https://lokeshLmp.github.io/EcoPlate/`

## Required Vite & Routing Configuration

- `vite.config.ts` sets `base: '/EcoPlate/'` so all bundled JavaScript, CSS, and `public/` assets (`favicon.svg`, `404.html`) resolve under `/EcoPlate/`.
- `HashRouter` ensures direct URL visits and browser refreshes on routes like `/#/pantry` or `/#/dashboard` work without server-side rewrite rules.
- `public/404.html` provides a fallback redirect to `/EcoPlate/#/...` if a user visits a non-hash path.

## Required GitHub Repository Settings

1. Open your repository on GitHub: **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions** (not "Deploy from a branch").
3. Ensure the `github-pages` environment (Settings → Environments) allows deployments from the `main` branch.

## CI/CD Workflow (`.github/workflows/deploy.yml`)

- **Triggers**: Pushes to `main` and manual `workflow_dispatch`.
- **Permissions**: Minimal scope (`contents: read`, `pages: write`, `id-token: write`).
- **Validation Gate**: Runs `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. Any failure stops the pipeline before deployment.
- **Publish**: Uploads `dist/` via `actions/upload-pages-artifact@v3` and deploys via `actions/deploy-pages@v4`.