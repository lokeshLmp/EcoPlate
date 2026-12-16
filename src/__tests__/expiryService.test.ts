import { describe, expect, it } from 'vitest';
import {
  classifyExpiry,
  enrichPantryWithExpiry,
  sortPantryItems,
  summarizeExpiry,
} from '@/services/inventory/expiryService';
import { PantryItem } from '@/types';

const refDate = new Date(2026, 11, 16); // Dec 16, 2026

describe('expiryService', () => {
  it('classifies expired, expiring today, use soon, and fresh accurately', () => {
    expect(classifyExpiry('2026-12-15', 3, refDate)).toEqual({
      status: 'Expired',
      daysUntilExpiry: -1,
    });
    expect(classifyExpiry('2026-12-16', 3, refDate)).toEqual({
      status: 'Expiring Today',
      daysUntilExpiry: 0,
    });
    expect(classifyExpiry('2026-12-19', 3, refDate)).toEqual({
      status: 'Use Soon',
      daysUntilExpiry: 3,
    });
    expect(classifyExpiry('2026-12-20', 3, refDate)).toEqual({
      status: 'Fresh',
      daysUntilExpiry: 4,
    });
  });

  it('handles invalid expiry dates safely without throwing', () => {
    expect(classifyExpiry('not-a-date', 3, refDate).status).toBe('Expired');
    expect(classifyExpiry('2026-02-30', 3, refDate).status).toBe('Expired');
  });

  it('summarizes and sorts items by earliest expiry and priority', () => {
    const base: Omit<PantryItem, 'id' | 'name' | 'expiryDate'> = {
      quantity: 1,
      unit: 'pcs',
      category: 'Produce',
      purchaseDate: '2026-12-10',
      createdAt: '2026-12-10T00:00:00Z',
      updatedAt: '2026-12-10T00:00:00Z',
    };

    const items: PantryItem[] = [
      { ...base, id: '1', name: 'Apples', expiryDate: '2026-12-25' },
      { ...base, id: '2', name: 'Spinach', expiryDate: '2026-12-16' },
      { ...base, id: '3', name: 'Milk', expiryDate: '2026-12-18', isPriority: true },
      { ...base, id: '4', name: 'Berries', expiryDate: '2026-12-14' },
    ];

    const enriched = enrichPantryWithExpiry(items, 3, refDate);
    expect(summarizeExpiry(enriched)).toEqual({
      total: 4,
      expired: 1,
      expiringToday: 1,
      useSoon: 1,
      fresh: 1,
    });

    const sorted = sortPantryItems(enriched, 'expiry-asc');
    expect(sorted.map((s) => s.name)).toEqual(['Berries', 'Spinach', 'Milk', 'Apples']);
  });
});