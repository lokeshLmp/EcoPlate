import { IngredientCategory, MeasurementUnit, MealSlot, SeasonName, UserPreferences } from '@/types';

export const APP_NAME = 'EcoPlate';
export const APP_TAGLINE = 'Local-First Food Waste Management & Sustainable Meal Planning';
export const STORAGE_SCHEMA_VERSION = 1;
export const DB_NAME = 'ecoplate_db';
export const PREFERENCES_STORAGE_KEY = 'ecoplate_preferences_v1';

export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  'Produce',
  'Protein',
  'Dairy',
  'Pantry',
  'Grains',
  'Beverages',
  'Other',
];

export const MEASUREMENT_UNITS: MeasurementUnit[] = [
  'g',
  'kg',
  'ml',
  'L',
  'pcs',
  'bunch',
  'cup',
  'tbsp',
  'pack',
];

export const MEAL_SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner'];

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const SEASONS: SeasonName[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  useSoonDaysThreshold: 3,
  sampleDataLoaded: false,
  defaultHouseholdServings: 2,
};