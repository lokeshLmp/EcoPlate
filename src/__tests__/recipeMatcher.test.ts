import { describe, expect, it } from 'vitest';
import { CURATED_RECIPES } from '@/data/recipes';
import {
  doesPantryItemMatchIngredient,
  findSubstitutionsForIngredient,
  matchRecipesToPantry,
} from '@/services/recipes/recipeMatcher';
import { PantryItemWithExpiry } from '@/types';

const makePantry = (
  name: string,
  expiryStatus: PantryItemWithExpiry['expiryStatus'],
  quantity = 200,
  unit: PantryItemWithExpiry['unit'] = 'g'
): PantryItemWithExpiry => ({
  id: `id_${name}_${quantity}`,
  name,
  quantity,
  unit,
  category: 'Produce',
  purchaseDate: '2026-12-14',
  expiryDate: '2026-12-17',
  expiryStatus,
  daysUntilExpiry: expiryStatus === 'Expired' ? -1 : 1,
  createdAt: '2026-12-14T00:00:00Z',
  updatedAt: '2026-12-14T00:00:00Z',
});

describe('recipeMatcher', () => {
  it('matches aliases and ignores expired pantry items', () => {
    const pantry = [
      makePantry('Free-Range Eggs', 'Fresh', 6, 'pcs'),
      makePantry('Fresh Spinach', 'Expiring Today', 150, 'g'),
      makePantry('Roma Tomatoes', 'Use Soon', 3, 'pcs'),
      makePantry('Olive Oil', 'Fresh', 250, 'ml'),
      makePantry('Blueberries', 'Expired', 120, 'g'),
    ];

    const matches = matchRecipesToPantry(CURATED_RECIPES, pantry);
    const omelette = matches.find((m) => m.recipe.id === 'recipe-spinach-herb-omelette');
    const berryBowl = matches.find((m) => m.recipe.id === 'recipe-berry-yogurt-parfait');

    expect(omelette).toBeDefined();
    expect(omelette?.matchPercentage).toBe(100);
    expect(omelette?.canMakeNow).toBe(true);
    expect(omelette?.expiringMatchedCount).toBe(2);

    expect(berryBowl?.missingIngredients.some((m) => m.normalizedKey === 'berries')).toBe(true);
  });

  it('prevents false-positive matching for Peanut Butter -> Olive Oil and Sparkling Water -> Flaxseed', () => {
    const omeletteRecipe = CURATED_RECIPES.find((r) => r.id === 'recipe-spinach-herb-omelette')!;
    const oliveOilIng = omeletteRecipe.ingredients.find((i) => i.normalizedKey === 'olive oil')!;

    expect(doesPantryItemMatchIngredient('Peanut Butter', oliveOilIng)).toBe(false);
    expect(doesPantryItemMatchIngredient('Olive Oil', oliveOilIng)).toBe(true);

    const pantryWithWater = [makePantry('Sparkling Water', 'Fresh', 1, 'L')];
    const eggSubs = findSubstitutionsForIngredient('eggs', pantryWithWater);
    const flaxSub = eggSubs[0]?.enrichedSubstitutes.find((s) => s.name.includes('Flaxseed'));
    expect(flaxSub?.inPantry).toBe(false);

    const pantryWithFlax = [makePantry('Ground Flaxseed', 'Fresh', 200, 'g')];
    const eggSubsWithFlax = findSubstitutionsForIngredient('eggs', pantryWithFlax);
    const flaxMatched = eggSubsWithFlax[0]?.enrichedSubstitutes.find((s) =>
      s.name.includes('Flaxseed')
    );
    expect(flaxMatched?.inPantry).toBe(true);
  });

  it('implements quantity-aware matching and marks partial vs unverified-unit availability', () => {
    const partialPantry = [
      makePantry('Free-Range Eggs', 'Fresh', 4, 'pcs'),
      makePantry('Fresh Spinach', 'Use Soon', 10, 'g'), // Needs 100g
      makePantry('Roma Tomatoes', 'Fresh', 2, 'pcs'),
      makePantry('Olive Oil', 'Fresh', 2, 'tbsp'),
    ];

    const partialMatch = matchRecipesToPantry(CURATED_RECIPES, partialPantry).find(
      (m) => m.recipe.id === 'recipe-spinach-herb-omelette'
    )!;
    expect(partialMatch.canMakeNow).toBe(false);
    expect(partialMatch.matchPercentage).toBeLessThan(100);
    expect(partialMatch.partialIngredients.map((p) => p.normalizedKey)).toContain('spinach');
    const spinachStatus = partialMatch.ingredientStatuses.find(
      (s) => s.ingredient.normalizedKey === 'spinach'
    );
    expect(spinachStatus?.availability).toBe('partial');
    expect(spinachStatus?.missingQuantity).toBe(90);

    const unverifiedUnitPantry = [
      makePantry('Free-Range Eggs', 'Fresh', 4, 'pcs'),
      makePantry('Fresh Spinach', 'Use Soon', 1, 'bunch'), // Incompatible with g
      makePantry('Roma Tomatoes', 'Fresh', 2, 'pcs'),
      makePantry('Olive Oil', 'Fresh', 2, 'tbsp'),
    ];
    const unverifiedMatch = matchRecipesToPantry(CURATED_RECIPES, unverifiedUnitPantry).find(
      (m) => m.recipe.id === 'recipe-spinach-herb-omelette'
    )!;
    const unverifiedSpinach = unverifiedMatch.ingredientStatuses.find(
      (s) => s.ingredient.normalizedKey === 'spinach'
    );
    expect(unverifiedSpinach?.availability).toBe('unverified-unit');
    expect(unverifiedSpinach?.unverifiedPantryNote).toContain('1 bunch');
  });
});