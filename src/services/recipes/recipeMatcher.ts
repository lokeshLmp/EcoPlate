import {
  PantryItemWithExpiry,
  Recipe,
  RecipeIngredient,
  RecipeIngredientMatchStatus,
  RecipeMatchResult,
  SubstituteOption,
  SubstitutionEntry,
} from '@/types';
import { SUBSTITUTION_DATASET } from '@/data/substitutions';
import { convertUnit, formatQuantity } from '@/utils/units';
import { normalizeIngredientName } from '@/utils/validation';

const SINGULAR_EXCEPTIONS: Record<string, string> = {
  berries: 'berry',
  strawberries: 'strawberry',
  blueberries: 'blueberry',
  raspberries: 'raspberry',
  tomatoes: 'tomato',
  potatoes: 'potato',
  leaves: 'leaf',
};

const DISQUALIFYING_PAIRINGS: Array<{ pantryIncludes: string; candidateEquals: string }> = [
  { pantryIncludes: 'peanut butter', candidateEquals: 'butter' },
  { pantryIncludes: 'almond butter', candidateEquals: 'butter' },
  { pantryIncludes: 'cashew butter', candidateEquals: 'butter' },
  { pantryIncludes: 'apple butter', candidateEquals: 'butter' },
  { pantryIncludes: 'cocoa butter', candidateEquals: 'butter' },
  { pantryIncludes: 'shea butter', candidateEquals: 'butter' },
  { pantryIncludes: 'baking powder', candidateEquals: 'garlic powder' },
  { pantryIncludes: 'coconut water', candidateEquals: 'water' },
  { pantryIncludes: 'sparkling water', candidateEquals: 'water' },
];

const GENERIC_SUBSTITUTE_TOKENS = new Set([
  'and',
  'with',
  'for',
  'per',
  'fresh',
  'plain',
  'ground',
  'water',
  'powder',
  'white',
  'ripe',
  'mashed',
  'shredded',
  'hard',
  'crumbled',
  'flat',
  'leaf',
  'cooked',
  'diced',
  'drained',
  'roasted',
  'neutral',
  'unsweetened',
  'evaporated',
  'brown',
  'green',
  'red',
  'bell',
  'wine',
]);

function singularizeWord(word: string): string {
  if (SINGULAR_EXCEPTIONS[word]) return SINGULAR_EXCEPTIONS[word];
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('es') && word.length > 4 && /(sh|ch|x|z|s)es$/.test(word)) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && word.length > 3 && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

function normalizeTokens(text: string): string[] {
  return normalizeIngredientName(text)
    .split(' ')
    .filter(Boolean)
    .map(singularizeWord);
}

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

  const pantryTokens = normalizeTokens(pantryName);
  const candidates = buildSearchTokens(recipeIngredient);

  for (const candidate of candidates) {
    if (normalizedPantry === candidate) return true;

    const blocked = DISQUALIFYING_PAIRINGS.some(
      (rule) =>
        normalizedPantry.includes(rule.pantryIncludes) && candidate === rule.candidateEquals
    );
    if (blocked) continue;

    const candidateTokens = normalizeTokens(candidate);
    if (candidateTokens.length === 0 || pantryTokens.length === 0) continue;

    // Candidate tokens fully present in pantry item (e.g. pantry "Fresh Spinach" matches "spinach")
    if (candidateTokens.every((w) => pantryTokens.includes(w))) {
      return true;
    }

    // Pantry tokens fully present in candidate (e.g. pantry "Chickpeas" matches "Cooked Chickpeas")
    if (pantryTokens.every((w) => candidateTokens.includes(w))) {
      return true;
    }
  }
  return false;
}

export function matchRecipesToPantry(
  recipes: Recipe[],
  pantryItems: PantryItemWithExpiry[]
): RecipeMatchResult[] {
  const usablePantry = pantryItems.filter((item) => item.expiryStatus !== 'Expired');

  const results = recipes.map((recipe): RecipeMatchResult => {
    const required = recipe.ingredients.filter((ing) => !ing.optional);
    const matchedIngredients: RecipeIngredient[] = [];
    const partialIngredients: RecipeIngredient[] = [];
    const missingIngredients: RecipeIngredient[] = [];
    const ingredientStatuses: RecipeIngredientMatchStatus[] = [];
    let expiringMatchedCount = 0;
    let requiredCreditSum = 0;

    for (const ing of recipe.ingredients) {
      const matches = usablePantry.filter((p) => doesPantryItemMatchIngredient(p.name, ing));
      if (matches.length === 0) {
        if (!ing.optional) {
          missingIngredients.push(ing);
        }
        ingredientStatuses.push({
          ingredient: ing,
          availability: 'missing',
          matchedPantryNames: [],
          missingQuantity: ing.quantity,
        });
        continue;
      }

      if (
        matches.some(
          (m) => m.expiryStatus === 'Expiring Today' || m.expiryStatus === 'Use Soon'
        )
      ) {
        expiringMatchedCount += 1;
      }

      let compatibleTotal = 0;
      let hasCompatibleUnit = false;
      const incompatibleNotes: string[] = [];

      for (const stock of matches) {
        const converted = convertUnit(stock.quantity, stock.unit, ing.unit);
        if (converted !== null) {
          hasCompatibleUnit = true;
          compatibleTotal += converted;
        } else {
          incompatibleNotes.push(`${formatQuantity(stock.quantity, stock.unit)} ${stock.name}`);
        }
      }

      const roundedAvailable = Number(compatibleTotal.toFixed(2));
      const matchedNames = matches.map((m) => m.name);

      if (hasCompatibleUnit) {
        if (roundedAvailable >= ing.quantity) {
          matchedIngredients.push(ing);
          if (!ing.optional) requiredCreditSum += 1;
          ingredientStatuses.push({
            ingredient: ing,
            availability: 'sufficient',
            matchedPantryNames: matchedNames,
            availableInRecipeUnit: roundedAvailable,
            missingQuantity: 0,
          });
        } else {
          partialIngredients.push(ing);
          const ratio = Math.max(0, Math.min(1, roundedAvailable / ing.quantity));
          if (!ing.optional) requiredCreditSum += ratio;
          ingredientStatuses.push({
            ingredient: ing,
            availability: 'partial',
            matchedPantryNames: matchedNames,
            availableInRecipeUnit: roundedAvailable,
            missingQuantity: Number((ing.quantity - roundedAvailable).toFixed(2)),
            unverifiedPantryNote:
              incompatibleNotes.length > 0 ? incompatibleNotes.join(', ') : undefined,
          });
        }
      } else {
        matchedIngredients.push(ing);
        if (!ing.optional) requiredCreditSum += 1;
        ingredientStatuses.push({
          ingredient: ing,
          availability: 'unverified-unit',
          matchedPantryNames: matchedNames,
          missingQuantity: 0,
          unverifiedPantryNote: incompatibleNotes.join(', '),
        });
      }
    }

    const matchPercentage =
      required.length === 0 ? 100 : Math.round((requiredCreditSum / required.length) * 100);

    const canMakeNow =
      required.length > 0 &&
      ingredientStatuses
        .filter((s) => !s.ingredient.optional)
        .every((s) => s.availability === 'sufficient' || s.availability === 'unverified-unit');

    return {
      recipe,
      matchPercentage,
      matchedIngredients,
      partialIngredients,
      missingIngredients,
      ingredientStatuses,
      expiringMatchedCount,
      canMakeNow,
    };
  });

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

function doesPantryMatchSubstituteClause(
  usablePantry: PantryItemWithExpiry[],
  clause: string
): boolean {
  const clauseTokens = normalizeTokens(clause).filter(
    (t) => t.length > 2 && !GENERIC_SUBSTITUTE_TOKENS.has(t)
  );
  if (clauseTokens.length === 0) return false;

  return usablePantry.some((p) => {
    const pantryTokens = normalizeTokens(p.name);
    // Require all primary tokens of the substitute clause (or exact primary core) to appear in pantry item
    return clauseTokens.every((token) => pantryTokens.includes(token));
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
      // Split composite substitutes like "Ground Flaxseed + Water" or "Flat-Leaf Parsley + Lemon Zest"
      // and require every non-trivial component to be matched (ignoring "+ Water").
      const clauses = sub.name
        .replace(/\(.*?\)/g, '')
        .split(/\s*\+\s*|\s+or\s+/i)
        .map((c) => c.trim())
        .filter((c) => c.length > 0 && normalizeIngredientName(c) !== 'water');

      const inPantry =
        clauses.length > 0 &&
        (sub.name.includes('+')
          ? clauses.every((c) => doesPantryMatchSubstituteClause(usablePantry, c))
          : clauses.some((c) => doesPantryMatchSubstituteClause(usablePantry, c)));

      return { ...sub, inPantry };
    }),
  }));
}