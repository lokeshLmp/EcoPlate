import { describe, expect, it } from 'vitest';
import { validatePantryInput } from '@/utils/validation';
import { convertUnit, toApproximateKg } from '@/utils/units';

describe('validatePantryInput', () => {
  it('rejects empty names, zero/negative quantities, and invalid dates', () => {
    const res = validatePantryInput({
      name: '   ',
      quantity: -5,
      unit: 'g',
      category: 'Produce',
      purchaseDate: '2026-02-30',
      expiryDate: '2026-12-01',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.name).toBeDefined();
    expect(res.errors.quantity).toBeDefined();
    expect(res.errors.purchaseDate).toBeDefined();
  });

  it('rejects expiry date earlier than purchase date', () => {
    const res = validatePantryInput({
      name: 'Spinach',
      quantity: 200,
      unit: 'g',
      category: 'Produce',
      purchaseDate: '2026-12-16',
      expiryDate: '2026-12-15',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.expiryDate).toMatch(/earlier/i);
  });

  it('accepts valid pantry input', () => {
    const res = validatePantryInput({
      name: 'Spinach',
      quantity: 200,
      unit: 'g',
      category: 'Produce',
      purchaseDate: '2026-12-15',
      expiryDate: '2026-12-18',
    });
    expect(res.valid).toBe(true);
  });
});

describe('units conversion', () => {
  it('converts compatible weight and volume units accurately', () => {
    expect(convertUnit(1.5, 'kg', 'g')).toBe(1500);
    expect(convertUnit(500, 'ml', 'L')).toBe(0.5);
    expect(convertUnit(2, 'pcs', 'g')).toBeNull();
  });

  it('normalizes units to approximate kg', () => {
    expect(toApproximateKg(500, 'g')).toBe(0.5);
    expect(toApproximateKg(2, 'kg')).toBe(2);
    expect(toApproximateKg(0, 'kg')).toBe(0);
    expect(toApproximateKg(-1, 'kg')).toBe(0);
  });
});