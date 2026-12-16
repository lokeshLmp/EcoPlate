# EcoPlate Architecture

## Design Principles

1. **Local-First & Zero-Backend**: All persistence, expiry computation, recipe matching, shopping list subtraction, and sustainability analytics run deterministically in the browser.
2. **Strict Separation of Concerns**:
   - `src/pages/` & `src/components/`: Presentation and user interaction only.
   - `src/services/`: Pure domain logic (`inventory`, `recipes`, `planner`, `sustainability`) and storage (`storage`).
   - `src/data/`: Curated static datasets (`recipes`, `substitutions`, `seasonal`, `sustainabilityFactors`, `sampleData`).
   - `src/app/providers/`: Application state (`AppDataProvider`) and theme management (`ThemeProvider`).
3. **Dynamic Derived State**: `ExpiryStatus` and `daysUntilExpiry` are never stored as stale fields—they are derived dynamically from `expiryDate` and the user's `useSoonDaysThreshold` setting.

## Routing & Code Splitting

EcoPlate uses React Router `HashRouter` for reliable GitHub Pages subpath routing (`https://lokeshLmp.github.io/EcoPlate/#/...`). Each route page is lazy-loaded via `React.lazy` and wrapped in `Suspense` + `ErrorBoundary`.

Vite's `manualChunks` configuration isolates `react`, `recharts` (`charts`), and `lucide-react` (`icons`) so initial route loads remain compact while Recharts loads only when visiting `/dashboard`.

## Data Flow

1. `AppDataProvider` calls `storageService.loadAll()` once on mount.
2. `storageService` reads from IndexedDB (`ecoplate_db`, version `1`) across four entity object stores (`pantry`, `mealPlans`, `shoppingList`, `wasteLogs`) and a `meta` store, falling back to `localStorage` if IndexedDB is unavailable.
3. Legacy `zp_pantry` and `zp_settings` keys from earlier versions are migrated non-destructively once if present.
4. All user mutations update React state and write back explicitly to IndexedDB, preventing mount-time overwrite races.