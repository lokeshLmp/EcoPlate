import { IngredientCategory, MeasurementUnit } from '@/types';
import { INGREDIENT_CATEGORIES, MEASUREMENT_UNITS } from '@/constants';
import { parseLocalDate } from '@/utils/date';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function normalizeIngredientName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ');
}

export function isValidCategory(value: unknown): value is IngredientCategory {
  return typeof value === 'string' && INGREDIENT_CATEGORIES.includes(value as IngredientCategory);
}

export function isValidUnit(value: unknown): value is MeasurementUnit {
  return typeof value === 'string' && MEASUREMENT_UNITS.includes(value as MeasurementUnit);
}

export function validatePantryInput(input: {
  name: string;
  quantity: number;
  unit: MeasurementUnit;
  category: IngredientCategory;
  purchaseDate: string;
  expiryDate: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    errors.name = 'Ingredient name is required.';
  } else if (trimmedName.length > 80) {
    errors.name = 'Ingredient name must be 80 characters or fewer.';
  }

  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    errors.quantity = 'Quantity must be greater than zero.';
  } else if (input.quantity > 100000) {
    errors.quantity = 'Quantity exceeds reasonable household bounds.';
  }

  if (!isValidUnit(input.unit)) {
    errors.unit = 'Select a valid measurement unit.';
  }

  if (!isValidCategory(input.category)) {
    errors.category = 'Select a valid category.';
  }

  const purchase = parseLocalDate(input.purchaseDate);
  if (!purchase) {
    errors.purchaseDate = 'Enter a valid purchase date (YYYY-MM-DD).';
  }

  const expiry = parseLocalDate(input.expiryDate);
  if (!expiry) {
    errors.expiryDate = 'Enter a valid expiry date (YYYY-MM-DD).';
  }

  if (purchase && expiry && expiry.getTime() < purchase.getTime()) {
    errors.expiryDate = 'Expiry date cannot be earlier than purchase date.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createId(prefix = 'eco'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}