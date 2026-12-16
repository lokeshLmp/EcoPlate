# EcoPlate

**Local-First Food Waste Management & Sustainable Meal Planning Platform**

EcoPlate is a static, offline-ready React and TypeScript web application designed to help households track pantry inventory, monitor ingredient expiry windows, discover recipes using available food, plan weekly meals, and log measurable food waste reductions directly in the browser.

Target GitHub Pages URL: `https://lokeshLmp.github.io/EcoPlate/`

---

## 1. Problem Statement

Household food waste frequently happens when perishable ingredients are forgotten at the back of a refrigerator, grocery lists duplicate items already in stock, or cooks lack quick ideas for using ingredients nearing expiry. Many sustainability apps rely on cloud accounts, paid external APIs, or decorative placeholder charts rather than reliable everyday kitchen workflows.

## 2. Project Objectives

- Maintain an accurate, searchable household pantry with live calendar expiry classification.
- Surface recipes that prioritize ingredients approaching expiry and provide safe culinary substitutions.
- Organize breakfast, lunch, and dinner across weeks and generate pantry-aware shopping lists.
- Track saved vs. discarded food mass and provide transparent, category-based CO2e estimates.
- Run 100% client-side on GitHub Pages without mandatory backends, accounts, or paid API keys.

## 3. Feature Overview

- **Smart Pantry & Expiry Intelligence (`/pantry`)**: Add, edit, delete, search, filter, and sort ingredients with positive-quantity validation, date validation, and dynamic status calculation (`Fresh`, `Use Soon`, `Expiring Today`, `Expired`).
- **Recipe Discovery & Matching (`/recipes`)**: Curated local recipe catalog ranked deterministically by pantry match percentage and expiring-soon ingredient priority, plus missing-ingredient detection.
- **Ingredient Substitution Finder (`/recipes` tab & modal)**: Curated culinary swaps (e.g., spinach, milk, butter, eggs, yogurt, lemon juice, garlic, tomatoes, rice, chickpeas, cheese) with ratios, context notes, and pantry availability indicators.
- **Weekly Meal Planner & Smart Shopping List (`/planner`)**: 7-day × 3-slot schedule with week navigation, custom or recipe meals, and one-click shopping list generation that subtracts compatible pantry quantities already in stock.
- **Sustainability Impact Dashboard & Waste Calculator (`/dashboard`)**: Recharts visualizations and totals computed strictly from stored pantry and waste-log records, with explicit distinction between sample baseline items and user-recorded logs.
- **Seasonal Food Guide (`/seasonal`)**: Curated produce guide with storage tips, typical shelf life, and clearly documented Temperate Northern Hemisphere baseline assumptions.
- **Data Management & Transparency (`/system`)**: IndexedDB persistence inspection, schema-validated JSON export/import, sample kitchen controls, destructive-reset confirmation, and full emission-factor methodology.

## 4. Screenshots

Screenshots can be captured from the live GitHub Pages deployment or local `npm run preview` build covering:
- Landing overview (`/#/`)
- Smart Pantry expiry dashboard (`/#/pantry`)
- Recipe matching & substitutions (`/#/recipes`)
- Weekly Meal Planner & Shopping List (`/#/planner`)
- Sustainability Impact & Waste Calculator (`/#/dashboard`)

## 5. Technology Stack

- **UI & Routing**: React 19, TypeScript 5.8 (`strict: true`), React Router (`HashRouter`)
- **Build, Styling & Motion**: Vite 6 (`base: '/EcoPlate/'`), Tailwind CSS v4 (`@tailwindcss/vite`), Motion (`motion/react`), Lucide React icons
- **Charts**: Recharts 3
- **Storage**: Browser IndexedDB (`ecoplate_db`) + `localStorage` preferences with fallback & schema validation
- **Testing & Linting**: Vitest, React Testing Library, `fake-indexeddb`, ESLint 10, `typescript-eslint`
- **Hosting**: GitHub Pages via GitHub Actions

## 6. Architecture

EcoPlate separates presentation (`src/pages`, `src/components`) from deterministic domain services (`src/services`), shared state (`src/app/providers`), and curated static datasets (`src/data`). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full breakdown.

## 7. Folder Structure

```text
EcoPlate/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD pipeline
├── docs/                          # Engineering & methodology documentation
├── public/                        # Static favicon and GitHub Pages 404 fallback
├── src/
│   ├── __tests__/                 # Unit, storage, migration, and routing tests
│   ├── app/                       # App shell, providers, context definitions, routes
│   ├── components/                # Reusable UI, layout, pantry, recipe, planner, dashboard
│   ├── constants/                 # App constants and default preferences
│   ├── data/                      # Curated recipes, substitutions, seasonal & CO2e datasets
│   ├── hooks/                     # Context hooks (useAppData, useTheme)
│   ├── pages/                     # Route-level lazy-loaded pages
│   ├── services/                  # Storage, expiry, recipe matching, shopping, analytics
│   ├── styles/                    # Tailwind v4 theme tokens and global accessibility CSS
│   ├── types/                     # Strict TypeScript interfaces
│   └── utils/                     # Calendar date, unit conversion, and validation helpers
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

## 8. Installation

**Prerequisites:** Node.js 20+ (tested on Node 24.18) and npm.

```bash
git clone https://github.com/lokeshLmp/EcoPlate.git
cd EcoPlate
npm ci
```

## 9. Development Commands

```bash
npm run dev        # Start Vite dev server on http://localhost:3000/EcoPlate/
npm run typecheck  # Run strict TypeScript check (tsc --noEmit)
npm run lint       # Run ESLint across all TypeScript/TSX files
```

## 10. Build Commands

```bash
npm run build      # Type-check and build static production assets into dist/
npm run preview    # Preview the built dist/ bundle locally
```

## 11. Testing Instructions

```bash
npm test           # Run all Vitest unit, storage, migration, and component tests
npm run test:watch # Run tests in watch mode during development
```

See [docs/TESTING.md](docs/TESTING.md) for test coverage and edge-case validation details.

## 12. GitHub Pages Deployment

EcoPlate builds to a static `dist/` directory with `base: '/EcoPlate/'` and deploys automatically via `.github/workflows/deploy.yml` when changes are pushed to `main` (or triggered manually via `workflow_dispatch`). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for required repository settings.

## 13. Data Persistence Explanation

Structured records (`pantry`, `mealPlans`, `shoppingList`, `wasteLogs`) are persisted locally in browser **IndexedDB** (`ecoplate_db`, schema v1), while lightweight UI preferences (`theme`, `useSoonDaysThreshold`, `defaultHouseholdServings`) are stored in `localStorage`.

> **Important:** Local browser data stays on your current device and browser profile. It is **not automatically synchronized across devices**. Use **Data & Guide → Export JSON Backup** to transfer or safeguard your records.

## 14. Security Considerations

- Zero backend dependencies and zero embedded API secrets (`@google/genai` and browser API key injections were removed).
- Strict import validation (`validateImportPayload`) enforces JSON structure, size limits (5 MB), schema version checks, and field sanitization before restoring backups.
- No `dangerouslySetInnerHTML` or dynamic code evaluation (`eval`).
See [docs/SECURITY.md](docs/SECURITY.md).

## 15. Environmental Calculation Methodology

All CO2e and food-mass figures in EcoPlate are directional household estimates computed from normalized ingredient mass (kg) and category-level lifecycle emission averages. See [docs/ENVIRONMENTAL-METHODOLOGY.md](docs/ENVIRONMENTAL-METHODOLOGY.md).

## 16. Known Limitations

- Local-only persistence: clearing browser site data deletes records unless exported beforehand.
- Unit conversion between incompatible families (e.g., `pcs` vs. `g`) cannot be subtracted automatically in shopping list generation and is flagged as a note instead.
- Seasonal produce windows use a Temperate Northern Hemisphere baseline and do not query live regional weather or agricultural market feeds.
- Curated recipes and substitutions are finite local datasets rather than an open-ended generative model.

## 17. Future Improvements

- Optional user-customizable recipes and custom seasonal zone profiles.
- Progressive Web App (PWA) service worker caching for full offline installability.
- Optional server-mediated AI meal assistant behind a secure backend proxy (never via browser-exposed keys).

## 18. Contribution Guidelines

1. Branch from `main` using a descriptive feature or fix branch.
2. Keep TypeScript strict (`npm run typecheck`) and ESLint clean (`npm run lint`).
3. Add or update unit/component tests (`npm test`) for any behavioral changes.
4. Verify `npm run build` succeeds before opening a pull request.

## 19. License

This repository does not currently include an open-source `LICENSE` file in version control. Consult the repository owner (`lokeshLmp`) regarding licensing terms before redistribution.