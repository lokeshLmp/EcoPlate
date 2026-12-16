import { PantryItem, PlannedMealEntry, ShoppingListItem, WasteLogEntry } from '@/types';
import { addDaysToDateString, getWeekStartDate, toLocalDateString } from '@/utils/date';
import { estimateCo2eKg } from '@/data/sustainabilityFactors';
import { toApproximateKg } from '@/utils/units';

export function buildSampleDataset(): {
  pantry: PantryItem[];
  mealPlans: PlannedMealEntry[];
  shoppingList: ShoppingListItem[];
  wasteLogs: WasteLogEntry[];
} {
  const today = toLocalDateString();
  const weekStart = getWeekStartDate();
  const nowIso = new Date().toISOString();

  const pantry: PantryItem[] = [
    {
      id: 'sample_pantry_spinach',
      name: 'Fresh Spinach',
      quantity: 200,
      unit: 'g',
      category: 'Produce',
      purchaseDate: addDaysToDateString(today, -4),
      expiryDate: today,
      notes: 'Great for omelettes, pasta, or quick stir-fries',
      isPriority: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_pantry_milk',
      name: 'Whole Milk',
      quantity: 750,
      unit: 'ml',
      category: 'Dairy',
      purchaseDate: addDaysToDateString(today, -5),
      expiryDate: addDaysToDateString(today, 2),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_pantry_eggs',
      name: 'Free-Range Eggs',
      quantity: 6,
      unit: 'pcs',
      category: 'Protein',
      purchaseDate: addDaysToDateString(today, -6),
      expiryDate: addDaysToDateString(today, 5),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_pantry_tomatoes',
      name: 'Roma Tomatoes',
      quantity: 4,
      unit: 'pcs',
      category: 'Produce',
      purchaseDate: addDaysToDateString(today, -3),
      expiryDate: addDaysToDateString(today, 1),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_pantry_oats',
      name: 'Rolled Oats',
      quantity: 800,
      unit: 'g',
      category: 'Grains',
      purchaseDate: addDaysToDateString(today, -14),
      expiryDate: addDaysToDateString(today, 90),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_pantry_chickpeas',
      name: 'Cooked Chickpeas',
      quantity: 400,
      unit: 'g',
      category: 'Pantry',
      purchaseDate: addDaysToDateString(today, -10),
      expiryDate: addDaysToDateString(today, 180),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_pantry_garlic',
      name: 'Garlic',
      quantity: 4,
      unit: 'pcs',
      category: 'Produce',
      purchaseDate: addDaysToDateString(today, -7),
      expiryDate: addDaysToDateString(today, 14),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_pantry_berries',
      name: 'Blueberries',
      quantity: 125,
      unit: 'g',
      category: 'Produce',
      purchaseDate: addDaysToDateString(today, -6),
      expiryDate: addDaysToDateString(today, -1),
      notes: 'Inspect carefully before use or freeze if still firm',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const mealPlans: PlannedMealEntry[] = [
    {
      id: 'sample_meal_1',
      weekStartDate: weekStart,
      dayIndex: 0,
      slot: 'Breakfast',
      recipeId: 'recipe-spinach-herb-omelette',
      customTitle: 'Spinach & Tomato Herb Omelette',
      servings: 2,
    },
    {
      id: 'sample_meal_2',
      weekStartDate: weekStart,
      dayIndex: 1,
      slot: 'Dinner',
      recipeId: 'recipe-chickpea-spinach-skillet',
      customTitle: 'Garlic Chickpea & Spinach Skillet',
      servings: 2,
    },
  ];

  const shoppingList: ShoppingListItem[] = [
    {
      id: 'sample_shop_1',
      name: 'Lemon',
      quantity: 2,
      unit: 'pcs',
      category: 'Produce',
      purchased: false,
      source: 'recipe',
      note: 'For Garlic Chickpea & Spinach Skillet',
      createdAt: nowIso,
    },
    {
      id: 'sample_shop_2',
      name: 'Olive Oil',
      quantity: 500,
      unit: 'ml',
      category: 'Pantry',
      purchased: false,
      source: 'manual',
      createdAt: nowIso,
    },
  ];

  const rawLogs: Array<Omit<WasteLogEntry, 'normalizedKg' | 'estimatedCo2eKg'>> = [
    {
      id: 'sample_waste_1',
      itemName: 'Baby Kale',
      category: 'Produce',
      quantity: 250,
      unit: 'g',
      outcome: 'saved',
      date: addDaysToDateString(today, -5),
      source: 'sample',
      notes: 'Used in soup before wilting',
      createdAt: nowIso,
    },
    {
      id: 'sample_waste_2',
      itemName: 'Plain Yogurt',
      category: 'Dairy',
      quantity: 400,
      unit: 'g',
      outcome: 'saved',
      date: addDaysToDateString(today, -3),
      source: 'sample',
      notes: 'Blended into overnight oats',
      createdAt: nowIso,
    },
    {
      id: 'sample_waste_3',
      itemName: 'Chicken Breast',
      category: 'Protein',
      quantity: 350,
      unit: 'g',
      outcome: 'saved',
      rescuedFromExpiry: true,
      date: addDaysToDateString(today, -2),
      source: 'sample',
      notes: 'Cooked on expiry day',
      createdAt: nowIso,
    },
    {
      id: 'sample_waste_4',
      itemName: 'Cilantro Bunch',
      category: 'Produce',
      quantity: 1,
      unit: 'bunch',
      outcome: 'discarded',
      date: addDaysToDateString(today, -1),
      source: 'sample',
      notes: 'Sample baseline waste event',
      createdAt: nowIso,
    },
  ];

  const wasteLogs: WasteLogEntry[] = rawLogs.map((entry) => {
    const normalizedKg = toApproximateKg(entry.quantity, entry.unit);
    return {
      ...entry,
      normalizedKg,
      estimatedCo2eKg: estimateCo2eKg(normalizedKg, entry.category),
    };
  });

  return { pantry, mealPlans, shoppingList, wasteLogs };
}