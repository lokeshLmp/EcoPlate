import {
  IngredientCategory,
  MeasurementUnit,
  PantryItemWithExpiry,
  PlannedMealEntry,
  Recipe,
  RecipeMatchResult,
  ShoppingListItem,
} from '@/types';
import { doesPantryItemMatchIngredient } from '@/services/recipes/recipeMatcher';
import { convertUnit } from '@/utils/units';
import { normalizeIngredientName } from '@/utils/validation';

export interface ShoppingGenerationResult {
  itemsToAdd: Array<Omit<ShoppingListItem, 'id' | 'createdAt'>>;
  skippedBecauseInPantry: string[];
  skippedBecauseAlreadyListed: string[];
}

interface AggregatedNeed {
  name: string;
  normalizedKey: string;
  aliases: string[];
  quantity: number;
  unit: MeasurementUnit;
  category: IngredientCategory;
  sources: Set<string>;
}

export function generateShoppingListFromMeals(
  weekMeals: PlannedMealEntry[],
  recipes: Recipe[],
  pantryItems: PantryItemWithExpiry[],
  existingShoppingList: ShoppingListItem[]
): ShoppingGenerationResult {
  const recipeById = new Map(recipes.map((r) => [r.id, r]));
  const aggregated = new Map<string, AggregatedNeed>();

  for (const meal of weekMeals) {
    if (!meal.recipeId) continue;
    const recipe = recipeById.get(meal.recipeId);
    if (!recipe) continue;

    const scale = meal.servings > 0 && recipe.servings > 0 ? meal.servings / recipe.servings : 1;

    for (const ing of recipe.ingredients) {
      if (ing.optional) continue;
      const scaledQty = Number((ing.quantity * scale).toFixed(2));
      const key = `${ing.normalizedKey}::${ing.unit}`;

      const existing = aggregated.get(key);
      if (existing) {
        existing.quantity = Number((existing.quantity + scaledQty).toFixed(2));
        existing.sources.add(recipe.title);
      } else {
        aggregated.set(key, {
          name: ing.name,
          normalizedKey: ing.normalizedKey,
          aliases: ing.aliases ?? [],
          quantity: scaledQty,
          unit: ing.unit,
          category: ing.category,
          sources: new Set([recipe.title]),
        });
      }
    }
  }

  const usablePantry = pantryItems.filter((item) => item.expiryStatus !== 'Expired');
  const activeShoppingKeys = new Set(
    existingShoppingList
      .filter((item) => !item.purchased)
      .map((item) => normalizeIngredientName(item.name))
  );

  const itemsToAdd: Array<Omit<ShoppingListItem, 'id' | 'createdAt'>> = [];
  const skippedBecauseInPantry: string[] = [];
  const skippedBecauseAlreadyListed: string[] = [];

  for (const need of aggregated.values()) {
    const normalizedNeedName = normalizeIngredientName(need.name);
    if (activeShoppingKeys.has(normalizedNeedName)) {
      skippedBecauseAlreadyListed.push(need.name);
      continue;
    }

    const matchingPantry = usablePantry.filter((p) =>
      doesPantryItemMatchIngredient(p.name, {
        name: need.name,
        normalizedKey: need.normalizedKey,
        aliases: need.aliases,
        quantity: need.quantity,
        unit: need.unit,
        category: need.category,
      })
    );

    let remainingQty = need.quantity;
    let incompatiblePantryNote: string | undefined;

    for (const stock of matchingPantry) {
      const converted = convertUnit(stock.quantity, stock.unit, need.unit);
      if (converted !== null) {
        remainingQty = Number((remainingQty - converted).toFixed(2));
      } else {
        incompatiblePantryNote = `Pantry has ${stock.quantity} ${stock.unit} (${stock.name})`;
      }
    }

    if (remainingQty <= 0) {
      skippedBecauseInPantry.push(need.name);
      continue;
    }

    const recipeList = Array.from(need.sources).slice(0, 2).join(', ');
    const noteParts = [`For ${recipeList}`];
    if (incompatiblePantryNote) noteParts.push(incompatiblePantryNote);

    itemsToAdd.push({
      name: need.name,
      quantity: remainingQty,
      unit: need.unit,
      category: need.category,
      purchased: false,
      source: 'meal-plan',
      note: noteParts.join(' • '),
    });
  }

  return {
    itemsToAdd,
    skippedBecauseInPantry,
    skippedBecauseAlreadyListed,
  };
}
export function getMissingShoppingItemsForRecipe(
  match: RecipeMatchResult,
  existingShoppingList: ShoppingListItem[]
): Array<Omit<ShoppingListItem, 'id' | 'createdAt'>> {
  const existingKeys = new Set(
    existingShoppingList.filter((s) => !s.purchased).map((s) => normalizeIngredientName(s.name))
  );
  return match.ingredientStatuses
    .filter(
      (status) =>
        !status.ingredient.optional &&
        (status.availability === 'missing' || status.availability === 'partial') &&
        status.missingQuantity > 0 &&
        !existingKeys.has(normalizeIngredientName(status.ingredient.name))
    )
    .map((status) => ({
      name: status.ingredient.name,
      quantity: status.missingQuantity,
      unit: status.ingredient.unit,
      category: status.ingredient.category,
      purchased: false,
      source: 'recipe' as const,
      note:
        status.availability === 'partial'
          ? `Remaining needed for ${match.recipe.title}`
          : `For ${match.recipe.title}`,
    }));
}
