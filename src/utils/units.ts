import { MeasurementUnit } from '@/types';

type UnitFamily = 'weight' | 'volume' | 'count';

const UNIT_FAMILY: Record<MeasurementUnit, UnitFamily> = {
  g: 'weight',
  kg: 'weight',
  ml: 'volume',
  L: 'volume',
  cup: 'volume',
  tbsp: 'volume',
  pcs: 'count',
  bunch: 'count',
  pack: 'count',
};

const FAMILY_BASE_FACTOR: Record<MeasurementUnit, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  L: 1000,
  cup: 240,
  tbsp: 15,
  pcs: 1,
  bunch: 1,
  pack: 1,
};

/**
 * Approximate mass in kilograms per unit for environmental impact estimates.
 * Weight units are exact; volume and count units use transparent household averages.
 */
const APPROX_KG_PER_UNIT: Record<MeasurementUnit, number> = {
  kg: 1,
  g: 0.001,
  L: 1,
  ml: 0.001,
  cup: 0.24,
  tbsp: 0.015,
  pcs: 0.15,
  bunch: 0.2,
  pack: 0.35,
};

export function toApproximateKg(quantity: number, unit: MeasurementUnit): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  return Number((quantity * APPROX_KG_PER_UNIT[unit]).toFixed(3));
}

export function areUnitsCompatible(a: MeasurementUnit, b: MeasurementUnit): boolean {
  if (a === b) return true;
  const familyA = UNIT_FAMILY[a];
  const familyB = UNIT_FAMILY[b];
  if (familyA === 'count' || familyB === 'count') {
    return a === b;
  }
  return familyA === familyB;
}

/**
 * Converts a quantity from `fromUnit` to `toUnit` when both share a compatible family.
 * Returns null if units are incompatible (e.g., pcs vs g).
 */
export function convertUnit(
  quantity: number,
  fromUnit: MeasurementUnit,
  toUnit: MeasurementUnit
): number | null {
  if (!areUnitsCompatible(fromUnit, toUnit)) return null;
  if (fromUnit === toUnit) return quantity;
  const inBase = quantity * FAMILY_BASE_FACTOR[fromUnit];
  return Number((inBase / FAMILY_BASE_FACTOR[toUnit]).toFixed(3));
}

export function formatQuantity(quantity: number, unit: MeasurementUnit): string {
  const rounded = Number.isInteger(quantity) ? String(quantity) : quantity.toFixed(2).replace(/\.?0+$/, '');
  return `${rounded} ${unit}`;
}