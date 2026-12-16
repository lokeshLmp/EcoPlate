export type Theme = 'light' | 'dark' | 'system';

export type IngredientCategory =
  | 'Produce'
  | 'Protein'
  | 'Dairy'
  | 'Pantry'
  | 'Grains'
  | 'Beverages'
  | 'Other';

export type MeasurementUnit =
  | 'g'
  | 'kg'
  | 'ml'
  | 'L'
  | 'pcs'
  | 'bunch'
  | 'cup'
  | 'tbsp'
  | 'pack';

export type ExpiryStatus = 'Fresh' | 'Use Soon' | 'Expiring Today' | 'Expired';

export interface PantryItem {
  id: string;
  name: string;
  quantity: number;
  unit: MeasurementUnit;
  category: IngredientCategory;
  purchaseDate: string;
  expiryDate: string;
  notes?: string;
  isPriority?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PantryItemWithExpiry extends PantryItem {
  expiryStatus: ExpiryStatus;
  daysUntilExpiry: number;
}

export type MealSlot = 'Breakfast' | 'Lunch' | 'Dinner';
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type RecipeDifficulty = 'Easy' | 'Medium' | 'Advanced';

export interface RecipeIngredient {
  name: string;
  normalizedKey: string;
  aliases?: string[];
  quantity: number;
  unit: MeasurementUnit;
  category: IngredientCategory;
  optional?: boolean;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  mealTypes: MealSlot[];
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: RecipeDifficulty;
  dietaryTags: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  tips?: string;
}

export type IngredientAvailability = 'sufficient' | 'partial' | 'unverified-unit' | 'missing';

export interface RecipeIngredientMatchStatus {
  ingredient: RecipeIngredient;
  availability: IngredientAvailability;
  matchedPantryNames: string[];
  availableInRecipeUnit?: number;
  missingQuantity: number;
  unverifiedPantryNote?: string;
}

export interface RecipeMatchResult {
  recipe: Recipe;
  matchPercentage: number;
  matchedIngredients: RecipeIngredient[];
  partialIngredients: RecipeIngredient[];
  missingIngredients: RecipeIngredient[];
  ingredientStatuses: RecipeIngredientMatchStatus[];
  expiringMatchedCount: number;
  canMakeNow: boolean;
}

export interface SubstituteOption {
  name: string;
  ratio: string;
  notes: string;
  dietaryFit: string[];
  inPantry?: boolean;
}

export interface SubstitutionEntry {
  id: string;
  ingredient: string;
  normalizedKey: string;
  category: IngredientCategory;
  substitutes: Omit<SubstituteOption, 'inPantry'>[];
}

export interface PlannedMealEntry {
  id: string;
  weekStartDate: string;
  dayIndex: DayOfWeek;
  slot: MealSlot;
  recipeId?: string;
  customTitle: string;
  servings: number;
  notes?: string;
}

export interface ShoppingListItem {
  id: string;
  name: string;
  quantity: number;
  unit: MeasurementUnit;
  category: IngredientCategory;
  purchased: boolean;
  source: 'manual' | 'recipe' | 'meal-plan';
  note?: string;
  createdAt: string;
}

export type WasteOutcome = 'saved' | 'discarded';

export interface WasteLogEntry {
  id: string;
  itemName: string;
  category: IngredientCategory;
  quantity: number;
  unit: MeasurementUnit;
  normalizedKg: number;
  outcome: WasteOutcome;
  rescuedFromExpiry?: boolean;
  estimatedCo2eKg: number;
  date: string;
  source: 'user' | 'sample';
  notes?: string;
  createdAt: string;
}

export type SeasonName = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export interface SeasonalIngredient {
  id: string;
  name: string;
  category: IngredientCategory;
  seasons: SeasonName[];
  peakMonths: string;
  storageTip: string;
  typicalShelfLifeDays: number;
  culinaryUses: string[];
}

export interface UserPreferences {
  theme: Theme;
  useSoonDaysThreshold: number;
  sampleDataLoaded: boolean;
  defaultHouseholdServings: number;
}

export interface EcoPlateExportPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'EcoPlate';
  preferences: UserPreferences;
  pantry: PantryItem[];
  mealPlans: PlannedMealEntry[];
  shoppingList: ShoppingListItem[];
  wasteLogs: WasteLogEntry[];
}