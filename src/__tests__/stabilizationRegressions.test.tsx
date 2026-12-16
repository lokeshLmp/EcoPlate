import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppDataProvider } from '@/app/providers/AppDataProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from '@/app/routes/AppRoutes';
import { storageService } from '@/services/storage/ecoPlateDb';
import { addDaysToDateString, toLocalDateString } from '@/utils/date';
import { PantryItem, ShoppingListItem } from '@/types';
import { STORAGE_SCHEMA_VERSION } from '@/constants';

function renderApp(route: string) {
  return render(
    <AppDataProvider>
      <ThemeProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppShell>
            <AppRoutes />
          </AppShell>
        </MemoryRouter>
      </ThemeProvider>
    </AppDataProvider>
  );
}

describe('Stabilization regression tests', () => {
  beforeEach(async () => {
    document.documentElement.classList.remove('dark');
    window.localStorage.clear();
    await storageService.resetAll();
  });

  it.each([2, 3, 5, 10])(
    'moves %i purchased shopping items to pantry atomically without losing any item',
    async (count) => {
      const user = userEvent.setup();
      const seededShopping: ShoppingListItem[] = Array.from({ length: count }, (_, idx) => ({
        id: `shop_${idx}`,
        name: `Batch Item ${idx + 1}`,
        quantity: idx + 1,
        unit: 'pcs',
        category: 'Produce',
        purchased: true,
        source: 'manual',
        createdAt: '2026-12-16T00:00:00Z',
      }));
      await storageService.saveShoppingList(seededShopping);

      renderApp('/planner');
      const shoppingTab = await screen.findByRole('button', { name: /^Shopping List \(/i });
      await user.click(shoppingTab);

      const moveBtn = await screen.findByRole('button', { name: /Add Purchased to Pantry/i });
      await user.click(moveBtn);

      await waitFor(async () => {
        const persisted = await storageService.loadAll();
        expect(persisted.pantry).toHaveLength(count);
        expect(persisted.shoppingList).toHaveLength(0);
      });

      const reloaded = await storageService.loadAll();
      for (let i = 0; i < count; i += 1) {
        expect(reloaded.pantry.some((p) => p.name === `Batch Item ${i + 1}`)).toBe(true);
      }
    }
  );

  it('keeps theme and other preferences synchronized across toggles, draft updates, and imports', async () => {
    const user = userEvent.setup();
    renderApp('/system');

    const themeBtn = await screen.findByRole('button', { name: /Switch to dark theme/i });
    await user.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const thresholdInput = await screen.findByLabelText(/Use Soon.*Window/i);
    await user.clear(thresholdInput);
    await user.type(thresholdInput, '5{Enter}');

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem('ecoplate_preferences_v1') || '{}');
      expect(saved.theme).toBe('dark');
      expect(saved.useSoonDaysThreshold).toBe(5);
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Import JSON with light theme -> active DOM theme updates immediately
    const importPayload = JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      exportedAt: '2026-12-16T00:00:00Z',
      app: 'EcoPlate',
      preferences: {
        theme: 'light',
        useSoonDaysThreshold: 4,
        sampleDataLoaded: false,
        defaultHouseholdServings: 3,
      },
      pantry: [],
      mealPlans: [],
      shoppingList: [],
      wasteLogs: [],
    });

    const fileInput = screen.getByLabelText(/Import EcoPlate JSON backup file/i);
    const file = new File([importPayload], 'backup.json', { type: 'application/json' });
    await user.upload(fileInput, file);

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(screen.getByText(/Backup imported and validated successfully/i)).toBeInTheDocument();
    });
  });

  it('keeps existing data intact when an invalid JSON import fails', async () => {
    const user = userEvent.setup();
    const existingItem: PantryItem = {
      id: 'keep_1',
      name: 'Preserved Oats',
      quantity: 500,
      unit: 'g',
      category: 'Grains',
      purchaseDate: '2026-12-10',
      expiryDate: '2027-01-10',
      createdAt: '2026-12-10T00:00:00Z',
      updatedAt: '2026-12-10T00:00:00Z',
    };
    await storageService.savePantry([existingItem]);

    renderApp('/system');
    const fileInput = await screen.findByLabelText(/Import EcoPlate JSON backup file/i);
    const badFile = new File(['{not-valid-json'], 'bad.json', { type: 'application/json' });
    await user.upload(fileInput, badFile);

    expect(await screen.findByText(/Invalid JSON file format/i)).toBeInTheDocument();
    const after = await storageService.loadAll();
    expect(after.pantry).toHaveLength(1);
    expect(after.pantry[0]?.name).toBe('Preserved Oats');
  });

  it('displays accurate Pantry expiry banner filters for expired-only, today-only, both, and none', async () => {
    const today = toLocalDateString();
    const yesterday = addDaysToDateString(today, -1);
    const freshDate = addDaysToDateString(today, 10);

    // Case 1: Only expired
    await storageService.savePantry([
      {
        id: 'exp_only',
        name: 'Expired Milk',
        quantity: 200,
        unit: 'ml',
        category: 'Dairy',
        purchaseDate: yesterday,
        expiryDate: yesterday,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z',
      },
      {
        id: 'fresh_1',
        name: 'Fresh Oats',
        quantity: 500,
        unit: 'g',
        category: 'Grains',
        purchaseDate: today,
        expiryDate: freshDate,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z',
      },
    ]);

    const user = userEvent.setup();
    const { unmount } = renderApp('/pantry');
    const filterExpiredBtn = await screen.findByRole('button', { name: /Filter Expired/i });
    expect(screen.queryByRole('button', { name: /Filter Expiring Today/i })).not.toBeInTheDocument();

    await user.click(filterExpiredBtn);
    expect(screen.getByText('Expired Milk')).toBeInTheDocument();
    expect(screen.queryByText('Fresh Oats')).not.toBeInTheDocument();
    unmount();

    // Case 2: Both expired and expiring today
    await storageService.savePantry([
      {
        id: 'exp_1',
        name: 'Expired Milk',
        quantity: 200,
        unit: 'ml',
        category: 'Dairy',
        purchaseDate: yesterday,
        expiryDate: yesterday,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z',
      },
      {
        id: 'today_1',
        name: 'Today Spinach',
        quantity: 100,
        unit: 'g',
        category: 'Produce',
        purchaseDate: yesterday,
        expiryDate: today,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z',
      },
    ]);

    const second = renderApp('/pantry');
    expect(await screen.findByRole('button', { name: /Filter Expiring Today/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Filter Expired/i })).toBeInTheDocument();
    second.unmount();

    // Case 3: No urgent items
    await storageService.savePantry([
      {
        id: 'fresh_only',
        name: 'Fresh Oats',
        quantity: 500,
        unit: 'g',
        category: 'Grains',
        purchaseDate: today,
        expiryDate: freshDate,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z',
      },
    ]);
    renderApp('/pantry');
    await screen.findByText('Fresh Oats');
    expect(screen.queryByRole('button', { name: /Filter Expired/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Filter Expiring Today/i })).not.toBeInTheDocument();
  });

  it('supports clearing and validating DraftNumberInput fields without snapping mid-typing', async () => {
    const user = userEvent.setup();
    await storageService.saveShoppingList([
      {
        id: 's_num_1',
        name: 'Carrots',
        quantity: 3,
        unit: 'pcs',
        category: 'Produce',
        purchased: false,
        source: 'manual',
        createdAt: '2026-12-16T00:00:00Z',
      },
    ]);

    renderApp('/planner');
    await user.click(await screen.findByRole('button', { name: /^Shopping List \(/i }));

    const qtyInput = await screen.findByLabelText(/Quantity for Carrots/i);
    await user.clear(qtyInput);
    expect(qtyInput).toHaveValue(null); // Allowed to stay empty while editing

    await user.tab(); // Blur empty -> validates and restores last valid value (3)
    expect(await screen.findByText(/Value must be at least 0.01/i)).toBeInTheDocument();
    expect(qtyInput).toHaveValue(3);

    await user.clear(qtyInput);
    await user.type(qtyInput, '12{Enter}');
    await waitFor(async () => {
      const loaded = await storageService.loadAll();
      expect(loaded.shoppingList[0]?.quantity).toBe(12);
    });
  });

  it('shows loading state instead of empty state while IndexedDB initialization is pending', async () => {
    let resolveLoad!: (val: Awaited<ReturnType<typeof storageService.loadAll>>) => void;
    const pendingPromise = new Promise<Awaited<ReturnType<typeof storageService.loadAll>>>(
      (res) => {
        resolveLoad = res;
      }
    );
    const spy = vi.spyOn(storageService, 'loadAll').mockReturnValueOnce(pendingPromise);

    renderApp('/pantry');
    expect(screen.getByLabelText(/Loading pantry/i)).toBeInTheDocument();
    expect(screen.queryByText(/Your pantry is currently empty/i)).not.toBeInTheDocument();

    resolveLoad({
      pantry: [],
      mealPlans: [],
      shoppingList: [],
      wasteLogs: [],
      preferences: {
        theme: 'system',
        useSoonDaysThreshold: 3,
        sampleDataLoaded: false,
        defaultHouseholdServings: 2,
      },
      storageMode: 'indexeddb',
    });

    expect(await screen.findByText(/Your pantry is currently empty/i)).toBeInTheDocument();
    spy.mockRestore();
  });

  it('preserves shopping items and displays storageError alert when pantry save fails', async () => {
    const user = userEvent.setup();
    await storageService.saveShoppingList([
      {
        id: 'shop_fail_1',
        name: 'Tomatoes',
        quantity: 2,
        unit: 'pcs',
        category: 'Produce',
        purchased: true,
        source: 'manual',
        createdAt: '2026-12-16T00:00:00Z',
      },
    ]);

    const saveSpy = vi
      .spyOn(storageService, 'savePantry')
      .mockRejectedValueOnce(new Error('Browser storage quota exceeded while saving pantry items.'));

    renderApp('/planner');
    await user.click(await screen.findByRole('button', { name: /^Shopping List \(/i }));
    await user.click(await screen.findByRole('button', { name: /Add Purchased to Pantry/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/quota exceeded/i);
    const loaded = await storageService.loadAll();
    expect(loaded.shoppingList).toHaveLength(1);
    expect(loaded.pantry).toHaveLength(0);
    saveSpy.mockRestore();
  });

  it('preserves early theme selection made before IndexedDB initialization resolves', async () => {
    const user = userEvent.setup();
    let resolveLoad!: (value: Awaited<ReturnType<typeof storageService.loadAll>>) => void;
    const spy = vi.spyOn(storageService, 'loadAll').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        })
    );

    renderApp('/system');

    const themeBtn = await screen.findByRole('button', { name: /Switch to dark theme/i });
    await user.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    resolveLoad({
      pantry: [],
      mealPlans: [],
      shoppingList: [],
      wasteLogs: [],
      preferences: {
        theme: 'system',
        useSoonDaysThreshold: 3,
        sampleDataLoaded: false,
        defaultHouseholdServings: 2,
      },
      storageMode: 'indexeddb',
    });

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    const thresholdInput = await screen.findByLabelText(/Use Soon.*Window/i);
    await user.clear(thresholdInput);
    await user.type(thresholdInput, '6{Enter}');

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem('ecoplate_preferences_v1') || '{}');
      expect(saved.theme).toBe('dark');
      expect(saved.useSoonDaysThreshold).toBe(6);
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    spy.mockRestore();
  });

  it('synchronizes dark and light imported theme preferences immediately and persists across reload', async () => {
    const user = userEvent.setup();
    const firstRender = renderApp('/system');

    const darkBackup = JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      exportedAt: '2026-12-16T00:00:00Z',
      app: 'EcoPlate',
      preferences: {
        theme: 'dark',
        useSoonDaysThreshold: 4,
        sampleDataLoaded: false,
        defaultHouseholdServings: 3,
      },
      pantry: [],
      mealPlans: [],
      shoppingList: [],
      wasteLogs: [],
    });

    const fileInputDark = await screen.findByLabelText(/Import EcoPlate JSON backup file/i);
    await user.upload(
      fileInputDark,
      new File([darkBackup], 'dark-backup.json', { type: 'application/json' })
    );

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(screen.getByText(/Backup imported and validated successfully/i)).toBeInTheDocument();
    });

    // Simulate page reload after dark import
    firstRender.unmount();
    const secondRender = renderApp('/system');
    await screen.findByLabelText(/Import EcoPlate JSON backup file/i);
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    // Import light theme backup and verify immediate switch + reload persistence
    const lightBackup = JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      exportedAt: '2026-12-16T00:00:00Z',
      app: 'EcoPlate',
      preferences: {
        theme: 'light',
        useSoonDaysThreshold: 2,
        sampleDataLoaded: false,
        defaultHouseholdServings: 2,
      },
      pantry: [],
      mealPlans: [],
      shoppingList: [],
      wasteLogs: [],
    });

    const fileInputLight = screen.getByLabelText(/Import EcoPlate JSON backup file/i);
    await user.upload(
      fileInputLight,
      new File([lightBackup], 'light-backup.json', { type: 'application/json' })
    );

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    secondRender.unmount();
    renderApp('/system');
    await screen.findByLabelText(/Import EcoPlate JSON backup file/i);
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      const saved = JSON.parse(window.localStorage.getItem('ecoplate_preferences_v1') || '{}');
      expect(saved.theme).toBe('light');
    });
  });
});