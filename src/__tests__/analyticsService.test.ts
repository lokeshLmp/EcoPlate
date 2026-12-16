import { describe, expect, it } from 'vitest';
import {
  buildCategoryBreakdown,
  buildRecentTrendSeries,
  computeSustainabilitySummary,
} from '@/services/sustainability/analyticsService';
import { PantryItemWithExpiry, WasteLogEntry } from '@/types';

describe('analyticsService', () => {
  it('returns clean empty state totals when there are no logs or pantry items', () => {
    const summary = computeSustainabilitySummary([], []);
    expect(summary).toEqual({
      managedCount: 0,
      expiringSoonOrTodayCount: 0,
      savedCount: 0,
      discardedCount: 0,
      savedKg: 0,
      discardedKg: 0,
      estimatedCo2eAvoidedKg: 0,
      diversionRatePercent: null,
      hasSampleData: false,
      sampleLogCount: 0,
      userLogCount: 0,
    });
    expect(buildCategoryBreakdown([])).toEqual([]);
  });

  it('computes totals, diversion rate, and sample vs user counts accurately', () => {
    const pantry: PantryItemWithExpiry[] = [
      {
        id: 'p1',
        name: 'Milk',
        quantity: 500,
        unit: 'ml',
        category: 'Dairy',
        purchaseDate: '2026-12-12',
        expiryDate: '2026-12-17',
        expiryStatus: 'Use Soon',
        daysUntilExpiry: 1,
        createdAt: '2026-12-12T00:00:00Z',
        updatedAt: '2026-12-12T00:00:00Z',
      },
    ];

    const logs: WasteLogEntry[] = [
      {
        id: 'w1',
        itemName: 'Spinach',
        category: 'Produce',
        quantity: 500,
        unit: 'g',
        normalizedKg: 0.5,
        outcome: 'saved',
        estimatedCo2eKg: 0.45,
        date: '2026-12-16',
        source: 'user',
        createdAt: '2026-12-16T00:00:00Z',
      },
      {
        id: 'w2',
        itemName: 'Tomatoes',
        category: 'Produce',
        quantity: 500,
        unit: 'g',
        normalizedKg: 0.5,
        outcome: 'discarded',
        estimatedCo2eKg: 0.45,
        date: '2026-12-16',
        source: 'sample',
        createdAt: '2026-12-16T00:00:00Z',
      },
    ];

    const summary = computeSustainabilitySummary(pantry, logs);
    expect(summary.savedKg).toBe(0.5);
    expect(summary.discardedKg).toBe(0.5);
    expect(summary.diversionRatePercent).toBe(50);
    expect(summary.userLogCount).toBe(1);
    expect(summary.sampleLogCount).toBe(1);
    expect(summary.hasSampleData).toBe(true);

    const trend = buildRecentTrendSeries(logs, 7, new Date(2026, 11, 16));
    expect(trend).toHaveLength(7);
    expect(trend[6]?.savedKg).toBe(0.5);
    expect(trend[6]?.discardedKg).toBe(0.5);
  });
});