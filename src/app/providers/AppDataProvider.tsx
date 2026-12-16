import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_PREFERENCES } from '@/constants';
import {
  IngredientCategory,
  MeasurementUnit,
  PantryItem,
  PlannedMealEntry,
  ShoppingListItem,
  UserPreferences,
  WasteLogEntry,
  WasteOutcome,
} from '@/types';
import { storageService } from '@/services/storage/ecoPlateDb';
import { validateImportPayload } from '@/services/storage/dataTransfer';
import { buildSampleDataset } from '@/data/sampleData';
import { createId } from '@/utils/validation';
import { toApproximateKg } from '@/utils/units';
import { estimateCo2eKg } from '@/data/sustainabilityFactors';
import { toLocalDateString } from '@/utils/date';

import { AppDataContext, AppDataContextValue } from '@/app/providers/appDataContext';

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [storageMode, setStorageMode] = useState<'indexeddb' | 'fallback'>('indexeddb');
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [mealPlans, setMealPlans] = useState<PlannedMealEntry[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>([]);
  const [wasteLogs, setWasteLogs] = useState<WasteLogEntry[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    let active = true;
    storageService
      .loadAll()
      .then((snapshot) => {
        if (!active) return;
        setPantry(snapshot.pantry);
        setMealPlans(snapshot.mealPlans);
        setShoppingList(snapshot.shoppingList);
        setWasteLogs(snapshot.wasteLogs);
        setPreferences(snapshot.preferences);
        setStorageMode(snapshot.storageMode);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const addPantryItem = useCallback(
    async (input: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const nextItem: PantryItem = {
        ...input,
        id: createId('pantry'),
        createdAt: now,
        updatedAt: now,
      };
      const updated = [nextItem, ...pantry];
      setPantry(updated);
      await storageService.savePantry(updated);
    },
    [pantry]
  );

  const updatePantryItem = useCallback(
    async (id: string, patch: Partial<Omit<PantryItem, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      const updated = pantry.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: now } : item
      );
      setPantry(updated);
      await storageService.savePantry(updated);
    },
    [pantry]
  );

  const deletePantryItem = useCallback(
    async (id: string) => {
      const updated = pantry.filter((item) => item.id !== id);
      setPantry(updated);
      await storageService.savePantry(updated);
    },
    [pantry]
  );

  const recordPantryOutcome = useCallback(
    async (id: string, outcome: WasteOutcome) => {
      const target = pantry.find((item) => item.id === id);
      if (!target) return;

      const normalizedKg = toApproximateKg(target.quantity, target.unit);
      const log: WasteLogEntry = {
        id: createId('log'),
        itemName: target.name,
        category: target.category,
        quantity: target.quantity,
        unit: target.unit,
        normalizedKg,
        outcome,
        estimatedCo2eKg: estimateCo2eKg(normalizedKg, target.category),
        date: toLocalDateString(),
        source: 'user',
        notes: outcome === 'saved' ? 'Logged as consumed from pantry' : 'Logged as discarded from pantry',
        createdAt: new Date().toISOString(),
      };

      const updatedPantry = pantry.filter((item) => item.id !== id);
      const updatedLogs = [log, ...wasteLogs];
      setPantry(updatedPantry);
      setWasteLogs(updatedLogs);
      await Promise.all([
        storageService.savePantry(updatedPantry),
        storageService.saveWasteLogs(updatedLogs),
      ]);
    },
    [pantry, wasteLogs]
  );

  const upsertMealPlan = useCallback(
    async (entry: Omit<PlannedMealEntry, 'id'> & { id?: string }) => {
      const next: PlannedMealEntry = {
        ...entry,
        id: entry.id ?? createId('meal'),
      };
      const exists = mealPlans.some((m) => m.id === next.id);
      const updated = exists
        ? mealPlans.map((m) => (m.id === next.id ? next : m))
        : [...mealPlans, next];
      setMealPlans(updated);
      await storageService.saveMealPlans(updated);
    },
    [mealPlans]
  );

  const removeMealPlan = useCallback(
    async (id: string) => {
      const updated = mealPlans.filter((m) => m.id !== id);
      setMealPlans(updated);
      await storageService.saveMealPlans(updated);
    },
    [mealPlans]
  );

  const addShoppingItems = useCallback(
    async (items: Array<Omit<ShoppingListItem, 'id' | 'createdAt'>>) => {
      if (items.length === 0) return;
      const now = new Date().toISOString();
      const created: ShoppingListItem[] = items.map((item) => ({
        ...item,
        id: createId('shop'),
        createdAt: now,
      }));
      const updated = [...created, ...shoppingList];
      setShoppingList(updated);
      await storageService.saveShoppingList(updated);
    },
    [shoppingList]
  );

  const updateShoppingItem = useCallback(
    async (id: string, patch: Partial<ShoppingListItem>) => {
      const updated = shoppingList.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      );
      setShoppingList(updated);
      await storageService.saveShoppingList(updated);
    },
    [shoppingList]
  );

  const removeShoppingItem = useCallback(
    async (id: string) => {
      const updated = shoppingList.filter((item) => item.id !== id);
      setShoppingList(updated);
      await storageService.saveShoppingList(updated);
    },
    [shoppingList]
  );

  const clearPurchasedShoppingItems = useCallback(async () => {
    const updated = shoppingList.filter((item) => !item.purchased);
    setShoppingList(updated);
    await storageService.saveShoppingList(updated);
  }, [shoppingList]);

  const addWasteLog = useCallback(
    async (input: {
      itemName: string;
      category: IngredientCategory;
      quantity: number;
      unit: MeasurementUnit;
      outcome: WasteOutcome;
      date?: string;
      notes?: string;
    }) => {
      const normalizedKg = toApproximateKg(input.quantity, input.unit);
      const entry: WasteLogEntry = {
        id: createId('log'),
        itemName: input.itemName.trim(),
        category: input.category,
        quantity: input.quantity,
        unit: input.unit,
        normalizedKg,
        outcome: input.outcome,
        estimatedCo2eKg: estimateCo2eKg(normalizedKg, input.category),
        date: input.date ?? toLocalDateString(),
        source: 'user',
        notes: input.notes?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      const updated = [entry, ...wasteLogs];
      setWasteLogs(updated);
      await storageService.saveWasteLogs(updated);
    },
    [wasteLogs]
  );

  const deleteWasteLog = useCallback(
    async (id: string) => {
      const updated = wasteLogs.filter((entry) => entry.id !== id);
      setWasteLogs(updated);
      await storageService.saveWasteLogs(updated);
    },
    [wasteLogs]
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      const next = storageService.savePreferences({ ...preferences, ...patch });
      setPreferences(next);
    },
    [preferences]
  );

  const loadSampleData = useCallback(async () => {
    const sample = buildSampleDataset();
    const mergedPantry = [
      ...pantry.filter((p) => !p.id.startsWith('sample_')),
      ...sample.pantry,
    ];
    const mergedMeals = [
      ...mealPlans.filter((m) => !m.id.startsWith('sample_')),
      ...sample.mealPlans,
    ];
    const mergedShop = [
      ...shoppingList.filter((s) => !s.id.startsWith('sample_')),
      ...sample.shoppingList,
    ];
    const mergedLogs = [
      ...wasteLogs.filter((w) => w.source !== 'sample'),
      ...sample.wasteLogs,
    ];

    setPantry(mergedPantry);
    setMealPlans(mergedMeals);
    setShoppingList(mergedShop);
    setWasteLogs(mergedLogs);

    const nextPrefs = storageService.savePreferences({ ...preferences, sampleDataLoaded: true });
    setPreferences(nextPrefs);

    await Promise.all([
      storageService.savePantry(mergedPantry),
      storageService.saveMealPlans(mergedMeals),
      storageService.saveShoppingList(mergedShop),
      storageService.saveWasteLogs(mergedLogs),
    ]);
  }, [pantry, mealPlans, shoppingList, wasteLogs, preferences]);

  const clearSampleData = useCallback(async () => {
    const nextPantry = pantry.filter((p) => !p.id.startsWith('sample_'));
    const nextMeals = mealPlans.filter((m) => !m.id.startsWith('sample_'));
    const nextShop = shoppingList.filter((s) => !s.id.startsWith('sample_'));
    const nextLogs = wasteLogs.filter((w) => w.source !== 'sample');

    setPantry(nextPantry);
    setMealPlans(nextMeals);
    setShoppingList(nextShop);
    setWasteLogs(nextLogs);

    const nextPrefs = storageService.savePreferences({ ...preferences, sampleDataLoaded: false });
    setPreferences(nextPrefs);

    await Promise.all([
      storageService.savePantry(nextPantry),
      storageService.saveMealPlans(nextMeals),
      storageService.saveShoppingList(nextShop),
      storageService.saveWasteLogs(nextLogs),
    ]);
  }, [pantry, mealPlans, shoppingList, wasteLogs, preferences]);

  const exportAllData = useCallback(() => storageService.exportSnapshot(), []);

  const importAllData = useCallback(
    async (rawJson: string): Promise<{ ok: boolean; error?: string }> => {
      const check = validateImportPayload(rawJson);
      if (!check.valid || !check.payload) {
        return { ok: false, error: check.error ?? 'Invalid backup file.' };
      }
      const snapshot = await storageService.importSnapshot(check.payload);
      setPantry(snapshot.pantry);
      setMealPlans(snapshot.mealPlans);
      setShoppingList(snapshot.shoppingList);
      setWasteLogs(snapshot.wasteLogs);
      setPreferences(snapshot.preferences);
      return { ok: true };
    },
    []
  );

  const resetAllData = useCallback(async () => {
    await storageService.resetAll();
    const nextPrefs = storageService.savePreferences({ ...preferences, sampleDataLoaded: false });
    setPantry([]);
    setMealPlans([]);
    setShoppingList([]);
    setWasteLogs([]);
    setPreferences(nextPrefs);
  }, [preferences]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      loading,
      storageMode,
      pantry,
      mealPlans,
      shoppingList,
      wasteLogs,
      preferences,
      addPantryItem,
      updatePantryItem,
      deletePantryItem,
      recordPantryOutcome,
      upsertMealPlan,
      removeMealPlan,
      addShoppingItems,
      updateShoppingItem,
      removeShoppingItem,
      clearPurchasedShoppingItems,
      addWasteLog,
      deleteWasteLog,
      updatePreferences,
      loadSampleData,
      clearSampleData,
      exportAllData,
      importAllData,
      resetAllData,
    }),
    [
      loading,
      storageMode,
      pantry,
      mealPlans,
      shoppingList,
      wasteLogs,
      preferences,
      addPantryItem,
      updatePantryItem,
      deletePantryItem,
      recordPantryOutcome,
      upsertMealPlan,
      removeMealPlan,
      addShoppingItems,
      updateShoppingItem,
      removeShoppingItem,
      clearPurchasedShoppingItems,
      addWasteLog,
      deleteWasteLog,
      updatePreferences,
      loadSampleData,
      clearSampleData,
      exportAllData,
      importAllData,
      resetAllData,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};
