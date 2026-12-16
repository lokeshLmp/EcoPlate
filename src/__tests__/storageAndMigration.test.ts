import { beforeEach, describe, expect, it } from 'vitest';
import { storageService } from '@/services/storage/ecoPlateDb';
import { validateImportPayload } from '@/services/storage/dataTransfer';
import { loadPreferences } from '@/services/storage/preferencesStorage';
import { PantryItem } from '@/types';

describe('storageService and migrations', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await storageService.resetAll();
  });

  it('persists and reloads pantry items via IndexedDB', async () => {
    const item: PantryItem = {
      id: 'p_test_1',
      name: 'Oats',
      quantity: 500,
      unit: 'g',
      category: 'Grains',
      purchaseDate: '2026-12-10',
      expiryDate: '2027-03-10',
      createdAt: '2026-12-10T00:00:00Z',
      updatedAt: '2026-12-10T00:00:00Z',
    };

    await storageService.savePantry([item]);
    const snapshot = await storageService.loadAll();
    expect(snapshot.pantry).toHaveLength(1);
    expect(snapshot.pantry[0]?.name).toBe('Oats');
  });

  it('migrates legacy ZeroPoint pantry items without data loss', async () => {
    window.localStorage.setItem(
      'zp_pantry',
      JSON.stringify([
        {
          id: 'legacy_1',
          name: 'SPINACH',
          quantity: '250g',
          expiryDate: '2026-12-18',
          category: 'Produce',
          isLocked: true,
        },
      ])
    );

    const snapshot = await storageService.loadAll();
    expect(snapshot.pantry).toHaveLength(1);
    expect(snapshot.pantry[0]?.name).toBe('SPINACH');
    expect(snapshot.pantry[0]?.quantity).toBe(250);
    expect(snapshot.pantry[0]?.unit).toBe('g');
    expect(snapshot.pantry[0]?.isPriority).toBe(true);
  });

  it('handles corrupted localStorage gracefully', () => {
    window.localStorage.setItem('ecoplate_preferences_v1', '{broken-json');
    const prefs = loadPreferences();
    expect(prefs.theme).toBe('system');
    expect(prefs.useSoonDaysThreshold).toBe(3);
  });

  it('validates export and import payloads and rejects malformed backups', async () => {
    expect(validateImportPayload('{bad').valid).toBe(false);
    expect(validateImportPayload(JSON.stringify({ app: 'Other', schemaVersion: 1 })).valid).toBe(
      false
    );
    expect(
      validateImportPayload(JSON.stringify({ app: 'EcoPlate', schemaVersion: 99 })).valid
    ).toBe(false);

    const exported = await storageService.exportSnapshot();
    const checked = validateImportPayload(JSON.stringify(exported));
    expect(checked.valid).toBe(true);
    expect(checked.payload?.app).toBe('EcoPlate');
  });
});