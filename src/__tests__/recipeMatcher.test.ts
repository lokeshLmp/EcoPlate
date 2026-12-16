import { describe, expect, it } from 'vitest';
import { CURATED_RECIPES } from '@/data/recipes';
import {
  findSubstitutionsForIngredient,
  matchRecipesToPantry,
} from '@/services/recipes/recipeMatcher';
import { PantryItemWithExpiry } from '@/types';

const makePantry = (
  name: string,
  expiryStatus: PantryItemWithExpiry['expiryStatus']
): PantryItemWithExpiry => ({
  id: `id_${name}`,
  name,
  quantity: 200,
  unit: 'g',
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
      makePantry('Free-Range Eggs', 'Fresh'),
      makePantry('Fresh Spinach', 'Expiring Today'),
      makePantry('Roma Tomatoes', 'Use Soon'),
      makePantry('Olive Oil', 'Fresh'),
      makePantry('Blueberries', 'Expired'),
    ];

    const matches = matchRecipesToPantry(CURATED_RECIPES, pantry);
    const omelette = matches.find((m) => m.recipe.id === 'recipe-spinach-herb-omelette');
    const berryBowl = matches.find((m) => m.recipe.id === 'recipe-berry-yogurt-parfait');

    expect(omelette).toBeDefined();
    expect(omelette?.matchPercentage).toBe(100);
    expect(omelette?.canMakeNow).toBe(true);
    expect(omelette?.expiringMatchedCount).toBe(2);

    // Expired blueberries must NOT count as available
    expect(berryBowl?.missingIngredients.some((m) => m.normalizedKey === 'berries')).toBe(true);
  });

  it('finds curated substitutions and detects available pantry substitutes', () => {
    const pantry = [makePantry('Baby Kale', 'Fresh')];
    const results = findSubstitutionsForIngredient('spinach', pantry);
    expect(results.length).toBe(1);
    expect(results[0]?.enrichedSubstitutes.find((s) => s.name === 'Baby Kale')?.inPantry).toBe(
      true
    );
  });
});