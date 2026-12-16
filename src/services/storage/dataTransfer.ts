import { DEFAULT_PREFERENCES, STORAGE_SCHEMA_VERSION } from '@/constants';
import {
  EcoPlateExportPayload,
  IngredientCategory,
  MealSlot,
  MeasurementUnit,
  PantryItem,
  PlannedMealEntry,
  ShoppingListItem,
  WasteLogEntry,
  WasteOutcome,
} from '@/types';
import { parseLocalDate, toLocalDateString } from '@/utils/date';
import { createId, isValidCategory, isValidUnit } from '@/utils/validation';
import { sanitizePreferences } from '@/services/storage/preferencesStorage';
import { estimateCo2eKg } from '@/data/sustainabilityFactors';
import { toApproximateKg } from '@/utils/units';

const VALID_SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner'];
const VALID_OUTCOMES: WasteOutcome[] = ['saved', 'discarded'];

export function sanitizePantryItems(raw: unknown): PantryItem[] {
  if (!Array.isArray(raw)) return [];
  const today = toLocalDateString();
  const result: PantryItem[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 80) : '';
    const quantity = typeof obj.quantity === 'number' ? obj.quantity : Number(obj.quantity);
    if (!name || !Number.isFinite(quantity) || quantity <= 0) continue;

    const unit: MeasurementUnit = isValidUnit(obj.unit) ? obj.unit : 'pcs';
    const category: IngredientCategory = isValidCategory(obj.category) ? obj.category : 'Other';
    const purchaseDate =
      typeof obj.purchaseDate === 'string' && parseLocalDate(obj.purchaseDate)
        ? obj.purchaseDate
        : today;
    const expiryDate =
      typeof obj.expiryDate === 'string' && parseLocalDate(obj.expiryDate)
        ? obj.expiryDate
        : today;

    result.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : createId('pantry'),
      name,
      quantity,
      unit,
      category,
      purchaseDate,
      expiryDate,
      notes: typeof obj.notes === 'string' ? obj.notes.slice(0, 240) : undefined,
      isPriority: Boolean(obj.isPriority),
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    });
  }
  return result;
}

export function sanitizeMealPlans(raw: unknown): PlannedMealEntry[] {
  if (!Array.isArray(raw)) return [];
  const result: PlannedMealEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const weekStartDate =
      typeof obj.weekStartDate === 'string' && parseLocalDate(obj.weekStartDate)
        ? obj.weekStartDate
        : null;
    const dayIndex = typeof obj.dayIndex === 'number' ? obj.dayIndex : -1;
    const slot = VALID_SLOTS.includes(obj.slot as MealSlot) ? (obj.slot as MealSlot) : null;
    const customTitle = typeof obj.customTitle === 'string' ? obj.customTitle.trim().slice(0, 120) : '';
    if (!weekStartDate || dayIndex < 0 || dayIndex > 6 || !slot || !customTitle) continue;

    const servings =
      typeof obj.servings === 'number' && Number.isFinite(obj.servings) && obj.servings >= 1
        ? Math.min(20, Math.round(obj.servings))
        : 2;

    result.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : createId('meal'),
      weekStartDate,
      dayIndex: dayIndex as PlannedMealEntry['dayIndex'],
      slot,
      recipeId: typeof obj.recipeId === 'string' ? obj.recipeId : undefined,
      customTitle,
      servings,
      notes: typeof obj.notes === 'string' ? obj.notes.slice(0, 240) : undefined,
    });
  }
  return result;
}

export function sanitizeShoppingList(raw: unknown): ShoppingListItem[] {
  if (!Array.isArray(raw)) return [];
  const result: ShoppingListItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 80) : '';
    const quantity = typeof obj.quantity === 'number' ? obj.quantity : Number(obj.quantity);
    if (!name || !Number.isFinite(quantity) || quantity <= 0) continue;

    const source =
      obj.source === 'recipe' || obj.source === 'meal-plan' || obj.source === 'manual'
        ? obj.source
        : 'manual';

    result.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : createId('shop'),
      name,
      quantity,
      unit: isValidUnit(obj.unit) ? obj.unit : 'pcs',
      category: isValidCategory(obj.category) ? obj.category : 'Other',
      purchased: Boolean(obj.purchased),
      source,
      note: typeof obj.note === 'string' ? obj.note.slice(0, 160) : undefined,
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    });
  }
  return result;
}

export function sanitizeWasteLogs(raw: unknown): WasteLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const today = toLocalDateString();
  const result: WasteLogEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const itemName = typeof obj.itemName === 'string' ? obj.itemName.trim().slice(0, 80) : '';
    const quantity = typeof obj.quantity === 'number' ? obj.quantity : Number(obj.quantity);
    if (!itemName || !Number.isFinite(quantity) || quantity <= 0) continue;

    const unit: MeasurementUnit = isValidUnit(obj.unit) ? obj.unit : 'pcs';
    const category: IngredientCategory = isValidCategory(obj.category) ? obj.category : 'Other';
    const outcome: WasteOutcome = VALID_OUTCOMES.includes(obj.outcome as WasteOutcome)
      ? (obj.outcome as WasteOutcome)
      : 'saved';
    const normalizedKg = toApproximateKg(quantity, unit);
    const estimatedCo2eKg = estimateCo2eKg(normalizedKg, category);
    const date = typeof obj.date === 'string' && parseLocalDate(obj.date) ? obj.date : today;

    result.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : createId('log'),
      itemName,
      category,
      quantity,
      unit,
      normalizedKg,
      outcome,
      rescuedFromExpiry: typeof obj.rescuedFromExpiry === 'boolean' ? obj.rescuedFromExpiry : undefined,
      estimatedCo2eKg,
      date,
      source: obj.source === 'sample' ? 'sample' : 'user',
      notes: typeof obj.notes === 'string' ? obj.notes.slice(0, 200) : undefined,
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    });
  }
  return result;
}

export function validateImportPayload(rawText: string): {
  valid: boolean;
  payload?: EcoPlateExportPayload;
  error?: string;
} {
  if (!rawText || rawText.length > 5_000_000) {
    return { valid: false, error: 'File is empty or exceeds the 5 MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'Invalid JSON file format.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Import data must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'EcoPlate') {
    return { valid: false, error: 'Unrecognized backup file (missing app: "EcoPlate").' };
  }

  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion < 1 || obj.schemaVersion > STORAGE_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Unsupported schema version (${String(obj.schemaVersion)}).`,
    };
  }

  const payload: EcoPlateExportPayload = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    app: 'EcoPlate',
    preferences: obj.preferences ? sanitizePreferences(obj.preferences) : { ...DEFAULT_PREFERENCES },
    pantry: sanitizePantryItems(obj.pantry),
    mealPlans: sanitizeMealPlans(obj.mealPlans),
    shoppingList: sanitizeShoppingList(obj.shoppingList),
    wasteLogs: sanitizeWasteLogs(obj.wasteLogs),
  };

  return { valid: true, payload };
}