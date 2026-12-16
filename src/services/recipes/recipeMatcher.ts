import {
  PantryItemWithExpiry,
  Recipe,
  RecipeIngredient,
  RecipeMatchResult,
  SubstituteOption,
  SubstitutionEntry,
} from '@/types';
import { SUBSTITUTION_DATASET } from '@/data/substitutions';
import { normalizeIngredientName } from '@/utils/validation';

function buildSearchTokens(item: RecipeIngredient): string[] {
  const tokens = [item.normalizedKey, item.name, ...(item.aliases ?? [])];
  return tokens.map(normalizeIngredientName).filter(Boolean);
}

export function doesPantryItemMatchIngredient(
  pantryName: string,
  recipeIngredient: RecipeIngredient
): boolean {
  const normalizedPantry = normalizeIngredientName(pantryName);
  if (!normalizedPantry) return false;

  const candidates = buildSearchTokens(recipeIngredient);
  for (const candidate of candidates) {
    if (normalizedPantry === candidate) return true;
    // Match whole-word containment, e.g. "fresh spinach" matches "spinach"
    const pantryWords = normalizedPantry.split(' ');
    const candidateWords = candidate.split(' ');
    if (candidateWords.every((w) => pantryWords.includes(w))) {
      return true;
    }
    if (pantryWords.every((w) => candidateWords.includes(w))) {
      return true;
    }
  }
  return false;
}

export function matchRecipesToPantry(
  recipes: Recipe[],
  pantryItems: PantryItemWithExpiry[]
): RecipeMatchResult[] {
  // Exclude expired items from active cooking readiness matches
  const usablePantry = pantryItems.filter((item) => item.expiryStatus !== 'Expired');

  const results = recipes.map((recipe): RecipeMatchResult => {
    const required = recipe.ingredients.filter((ing) => !ing.optional);
    const matchedIngredients: RecipeIngredient[] = [];
    const missingIngredients: RecipeIngredient[] = [];
    let expiringMatchedCount = 0;

    for (const ing of recipe.ingredients) {
      const matches = usablePantry.filter((p) => doesPantryItemMatchIngredient(p.name, ing));
      if (matches.length > 0) {
        matchedIngredients.push(ing);
        if (
          matches.some(
            (m) => m.expiryStatus === 'Expiring Today' || m.expiryStatus === 'Use Soon'
          )
        ) {
          expiringMatchedCount += 1;
        }
      } else if (!ing.optional) {
        missingIngredients.push(ing);
      }
    }

    const requiredMatchedCount = required.filter((req) =>
      matchedIngredients.some((m) => m.normalizedKey === req.normalizedKey)
    ).length;

    const matchPercentage =
      required.length === 0 ? 100 : Math.round((requiredMatchedCount / required.length) * 100);

    return {
      recipe,
      matchPercentage,
      matchedIngredients,
      missingIngredients,
      expiringMatchedCount,
      canMakeNow: required.length > 0 && missingIngredients.length === 0,
    };
  });

  // Prioritize recipes rescuing expiring items, then higher match %, then shorter total time
  return results.sort((a, b) => {
    if (a.matchPercentage !== b.matchPercentage) {
      return b.matchPercentage - a.matchPercentage;
    }
    if (a.expiringMatchedCount !== b.expiringMatchedCount) {
      return b.expiringMatchedCount - a.expiringMatchedCount;
    }
    return (
      a.recipe.prepMinutes +
      a.recipe.cookMinutes -
      (b.recipe.prepMinutes + b.recipe.cookMinutes)
    );
  });
}

export function findSubstitutionsForIngredient(
  ingredientQuery: string,
  pantryItems: PantryItemWithExpiry[]
): Array<SubstitutionEntry & { enrichedSubstitutes: SubstituteOption[] }> {
  const normalizedQuery = normalizeIngredientName(ingredientQuery);
  const usablePantry = pantryItems.filter((p) => p.expiryStatus !== 'Expired');

  const entries = normalizedQuery
    ? SUBSTITUTION_DATASET.filter((entry) => {
        const key = normalizeIngredientName(entry.normalizedKey);
        const label = normalizeIngredientName(entry.ingredient);
        return (
          key.includes(normalizedQuery) ||
          normalizedQuery.includes(key) ||
          label.includes(normalizedQuery)
        );
      })
    : SUBSTITUTION_DATASET;

  return entries.map((entry) => ({
    ...entry,
    enrichedSubstitutes: entry.substitutes.map((sub) => {
      const subTokens = normalizeIngredientName(sub.name)
        .split(' ')
        .filter((t) => t.length > 2 && !['and', 'with', 'for', 'fresh', 'plain'].includes(t));
      const inPantry = usablePantry.some((p) => {
        const pNorm = normalizeIngredientName(p.name);
        return subTokens.some((token) => pNorm.includes(token));
      });
      return { ...sub, inPantry };
    }),
  }));
}