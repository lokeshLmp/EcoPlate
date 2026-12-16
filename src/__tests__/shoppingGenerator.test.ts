import { describe, expect, it } from 'vitest';
import { CURATED_RECIPES } from '@/data/recipes';
import { generateShoppingListFromMeals } from '@/services/planner/shoppingGenerator';
import { PantryItemWithExpiry, PlannedMealEntry, ShoppingListItem } from '@/types';

describe('shoppingGenerator', () => {
  it('skips pantry-covered ingredients and subtracts partial quantities', () => {
    const pantry: PantryItemWithExpiry[] = [
      {
        id: 'p1',
        name: 'Free-Range Eggs',
        quantity: 6,
        unit: 'pcs',
        category: 'Protein',
        purchaseDate: '2026-12-14',
        expiryDate: '2026-12-20',
        expiryStatus: 'Fresh',
        daysUntilExpiry: 4,
        createdAt: '2026-12-14T00:00:00Z',
        updatedAt: '2026-12-14T00:00:00Z',
      },
      {
        id: 'p2',
        name: 'Fresh Spinach',
        quantity: 40,
        unit: 'g',
        category: 'Produce',
        purchaseDate: '2026-12-14',
        expiryDate: '2026-12-17',
        expiryStatus: 'Use Soon',
        daysUntilExpiry: 1,
        createdAt: '2026-12-14T00:00:00Z',
        updatedAt: '2026-12-14T00:00:00Z',
      },
    ];

    const meals: PlannedMealEntry[] = [
      {
        id: 'm1',
        weekStartDate: '2026-12-14',
        dayIndex: 0,
        slot: 'Breakfast',
        recipeId: 'recipe-spinach-herb-omelette',
        customTitle: 'Spinach & Tomato Herb Omelette',
        servings: 2,
      },
    ];

    const existingList: ShoppingListItem[] = [
      {
        id: 's1',
        name: 'Tomatoes',
        quantity: 2,
        unit: 'pcs',
        category: 'Produce',
        purchased: false,
        source: 'manual',
        createdAt: '2026-12-14T00:00:00Z',
      },
    ];

    const result = generateShoppingListFromMeals(meals, CURATED_RECIPES, pantry, existingList);

    expect(result.skippedBecauseInPantry).toContain('Eggs');
    expect(result.skippedBecauseAlreadyListed).toContain('Tomatoes');

    const spinachItem = result.itemsToAdd.find((i) => i.name === 'Spinach');
    expect(spinachItem).toBeDefined();
    expect(spinachItem?.quantity).toBe(60); // 100g needed - 40g in pantry
    expect(spinachItem?.unit).toBe('g');
  });
});