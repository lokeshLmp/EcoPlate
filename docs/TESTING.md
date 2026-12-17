# Testing & Verification Strategy

## Automated Test Suite (`Vitest` + `React Testing Library` + `fake-indexeddb`)

Run all tests with:

```bash
npm test
```

### Coverage Scope

- `src/__tests__/expiryService.test.ts`: Calendar day difference, `Expired` / `Expiring Today` / `Use Soon` / `Fresh` classification, invalid dates, sorting, and summary counts.
- `src/__tests__/validationAndUnits.test.ts`: Empty/oversized names, negative/zero quantities, invalid calendar dates, expiry-before-purchase rejection, weight/volume conversions, and incompatible unit handling.
- `src/__tests__/recipeMatcher.test.ts`: Ingredient alias matching, exclusion of expired pantry items, expiring-item prioritization, and pantry-aware substitution matching.
- `src/__tests__/shoppingGenerator.test.ts`: Skipping items covered by pantry stock, subtracting partial compatible quantities, avoiding duplicate active shopping items.
- `src/__tests__/analyticsService.test.ts`: Empty dashboard state, saved vs. discarded totals, diversion rate calculation, 7-day/30-day/monthly trends, rescued-from-expiry tracking, and sample vs. user log separation.
- `src/__tests__/storageAndMigration.test.ts`: IndexedDB persistence round-trips, legacy `zp_pantry` migration, corrupted `localStorage` recovery, and backup import validation.
- `src/__tests__/appRoutingAndPages.test.tsx`: Route rendering (`/`, `/pantry`, `/recipes`, `/seasonal`, `*` 404 fallback), interactive form validation, recipe modal inspection, and regional disclosure verification.
- `src/__tests__/plannerRedesign.test.tsx`: Redesigned weekly planner week/month/year navigation, keyboard-accessible 7-day tablist selection, dedicated Breakfast/Lunch/Dinner slot cards, recipe/custom meal creation, inline servings adjustment, RecipeDetailModal inspection, weekly overview summaries, and pantry-aware shopping list generation.
- `src/__tests__/voiceIngredientInput.test.tsx`: Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) feature detection, unsupported browser fallback, interim/final transcript handling, conservative quantity/unit parsing (`parseVoiceIngredientTranscript`), overwrite preservation, permission denial/error recovery, stop action, and unmount cleanup.
- `src/__tests__/stabilizationRegressions.test.tsx`: End-to-end UI and persistence regression tests covering batch purchased-item transfers, theme & preference race-safe synchronization (including early toggles during loading and JSON imports), strict ingredient/quantity recipe matching, pantry expiry banner filtering, validated numeric draft inputs, empty loading-state protection, failed import recovery, and modal Escape/focus handling.

## Static & Build Checks

- `npm run typecheck`: Strict TypeScript (`tsc --noEmit`).
- `npm run lint`: ESLint 10 with `typescript-eslint`, `react-hooks`, and `react-refresh` (0 errors, 0 warnings).
- `npm run build`: Production Vite build (`dist/`) verified against `/EcoPlate/` base paths.