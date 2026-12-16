# Security & Privacy Architecture

## No Embedded Secrets or Paid APIs

Earlier versions of the project bundled `@google/genai` and injected `GEMINI_API_KEY` into the frontend JavaScript build via Vite `define`. Because static sites shipped to GitHub Pages are completely public, any credential bundled in client code can be extracted by any visitor.

EcoPlate removes `@google/genai` and all `API_KEY` / `GEMINI_API_KEY` build definitions entirely. All intelligence (expiry classification, recipe matching, substitutions, shopping list subtraction, and waste calculations) executes deterministically in the browser.

If generative AI features are added in the future, they must be routed through an authenticated, rate-limited backend proxy—never directly from client-side code.

## Storage & Import Validation

- **Sanitized Reads**: Records loaded from IndexedDB or `localStorage` pass through strict type guards and sanitizers (`sanitizePantryItems`, `sanitizeMealPlans`, `sanitizeShoppingList`, `sanitizeWasteLogs`, `sanitizePreferences`). Corrupted JSON falls back cleanly without crashing the UI.
- **Validated Imports**: `validateImportPayload` rejects files larger than 5 MB, invalid JSON, unrecognized `app` identifiers, and unsupported schema versions before sanitizing and applying imported backups.
- **XSS & Link Hygiene**: No `dangerouslySetInnerHTML`, `innerHTML`, or `eval` calls are used anywhere in the application. External links use `rel="noopener noreferrer"`.
- **Dependency Hygiene**: `npm audit --audit-level=moderate` reports 0 known vulnerabilities.