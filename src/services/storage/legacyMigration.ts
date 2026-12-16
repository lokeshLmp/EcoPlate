import { IngredientCategory, MeasurementUnit, PantryItem } from '@/types';
import { toLocalDateString, parseLocalDate } from '@/utils/date';
import { createId, isValidCategory } from '@/utils/validation';

const LEGACY_PANTRY_KEY = 'zp_pantry';
const MIGRATION_FLAG_KEY = 'ecoplate_legacy_migrated_v1';

function parseLegacyQuantity(raw: unknown): { quantity: number; unit: MeasurementUnit } {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return { quantity: raw, unit: 'pcs' };
  }
  if (typeof raw !== 'string') {
    return { quantity: 1, unit: 'pcs' };
  }
  const match = raw.trim().match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?/);
  if (!match) return { quantity: 1, unit: 'pcs' };
  const num = Number(match[1]);
  const unitToken = (match[2] ?? '').toLowerCase();
  const unitMap: Record<string, MeasurementUnit> = {
    g: 'g',
    gram: 'g',
    grams: 'g',
    kg: 'kg',
    ml: 'ml',
    l: 'L',
    liter: 'L',
    liters: 'L',
    pc: 'pcs',
    pcs: 'pcs',
    unit: 'pcs',
    units: 'pcs',
    bunch: 'bunch',
    cup: 'cup',
    cups: 'cup',
    tbsp: 'tbsp',
    pack: 'pack',
  };
  return {
    quantity: Number.isFinite(num) && num > 0 ? num : 1,
    unit: unitMap[unitToken] ?? 'pcs',
  };
}

export function extractLegacyPantryItems(): PantryItem[] {
  try {
    if (window.localStorage.getItem(MIGRATION_FLAG_KEY) === 'true') {
      return [];
    }
    const raw = window.localStorage.getItem(LEGACY_PANTRY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const today = toLocalDateString();
    const migrated: PantryItem[] = [];

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim() : '';
      if (!name) continue;

      const { quantity, unit } = parseLegacyQuantity(obj.quantity);
      const category: IngredientCategory = isValidCategory(obj.category) ? obj.category : 'Other';
      const expiryDate =
        typeof obj.expiryDate === 'string' && parseLocalDate(obj.expiryDate)
          ? obj.expiryDate
          : today;

      migrated.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id : createId('pantry'),
        name,
        quantity,
        unit,
        category,
        purchaseDate: today,
        expiryDate,
        isPriority: Boolean(obj.isLocked),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    return migrated;
  } catch {
    return [];
  }
}

export function markLegacyMigrated(): void {
  try {
    window.localStorage.setItem(MIGRATION_FLAG_KEY, 'true');
  } catch {
    // Ignore
  }
}