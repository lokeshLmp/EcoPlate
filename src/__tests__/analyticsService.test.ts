import { describe, expect, it } from 'vitest';
import {
  buildCategoryBreakdown,
  buildMonthlyAggregation,
  buildRecentTrendSeries,
  computeSustainabilitySummary,
} from '@/services/sustainability/analyticsService';
import { PantryItemWithExpiry, WasteLogEntry } from '@/types';

describe('analyticsService', () => {
  it('returns clean empty state totals when there are no logs or pantry items', () => {
    const summary = computeSustainabilitySummary([], []);
    expect(summary.savedKg).toBe(0);
    expect(summary.discardedKg).toBe(0);
    expect(summary.diversionRatePercent).toBeNull();
    expect(summary.userOnly.savedKg).toBe(0);
    expect(buildCategoryBreakdown([])).toEqual([]);
    expect(buildMonthlyAggregation([])).toEqual([]);
  });

  it('separates user vs sample metrics, rescued-from-expiry counts, and 30d/monthly trends', () => {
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
        rescuedFromExpiry: true,
        estimatedCo2eKg: 0.45,
        date: '2026-12-16',
        source: 'user',
        createdAt: '2026-12-16T00:00:00Z',
      },
      {
        id: 'w2',
        itemName: 'Oats',
        category: 'Grains',
        quantity: 1000,
        unit: 'g',
        normalizedKg: 1.0,
        outcome: 'saved',
        rescuedFromExpiry: false,
        estimatedCo2eKg: 1.2,
        date: '2026-11-20',
        source: 'user',
        createdAt: '2026-11-20T00:00:00Z',
      },
      {
        id: 'w3',
        itemName: 'Sample Cilantro',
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
    expect(summary.userLogCount).toBe(2);
    expect(summary.sampleLogCount).toBe(1);
    expect(summary.userOnly.savedKg).toBe(1.5);
    expect(summary.userOnly.rescuedFromExpiryCount).toBe(1);
    expect(summary.userOnly.rescuedFromExpiryKg).toBe(0.5);
    expect(summary.userOnly.ordinarySavedCount).toBe(1);
    expect(summary.userOnly.discardedKg).toBe(0);
    expect(summary.sampleOnly.discardedKg).toBe(0.5);

    const trend30 = buildRecentTrendSeries(logs, 30, new Date(2026, 11, 16));
    expect(trend30).toHaveLength(30);
    expect(trend30[29]?.savedKg).toBe(0.5);

    const monthly = buildMonthlyAggregation(logs);
    expect(monthly.map((m) => m.monthKey)).toEqual(['2026-11', '2026-12']);
    expect(monthly[0]?.savedKg).toBe(1.0);
    expect(monthly[1]?.savedKg).toBe(0.5);
    expect(monthly[1]?.discardedKg).toBe(0.5);
  });
});