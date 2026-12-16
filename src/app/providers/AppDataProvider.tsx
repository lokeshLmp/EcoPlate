import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { loadPreferences } from '@/services/storage/preferencesStorage';
import { validateImportPayload } from '@/services/storage/dataTransfer';
import { buildSampleDataset } from '@/data/sampleData';
import { classifyExpiry } from '@/services/inventory/expiryService';
import { createId } from '@/utils/validation';
import { toApproximateKg } from '@/utils/units';
import { estimateCo2eKg } from '@/data/sustainabilityFactors';
import { toLocalDateString } from '@/utils/date';
import { AppDataContext, AppDataContextValue } from '@/app/providers/appDataContext';

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [storageMode, setStorageMode] = useState<'indexeddb' | 'fallback'>('indexeddb');
  const [storageError, setStorageError] = useState<string | null>(null);
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [mealPlans, setMealPlans] = useState<PlannedMealEntry[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>([]);
  const [wasteLogs, setWasteLogs] = useState<WasteLogEntry[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());

  // Refs prevent stale closures across sequential async writes and rapid updates
  const pantryRef = useRef<PantryItem[]>(pantry);
  const mealPlansRef = useRef<PlannedMealEntry[]>(mealPlans);
  const shoppingListRef = useRef<ShoppingListItem[]>(shoppingList);
  const wasteLogsRef = useRef<WasteLogEntry[]>(wasteLogs);
  const preferencesRef = useRef<UserPreferences>(preferences);

  const loadPromiseRef = useRef<Promise<void> | null>(null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const preferencesModifiedRef = useRef(false);

  useEffect(() => {
    let active = true;
    const loadPromise = storageService
      .loadAll()
      .then((snapshot) => {
        if (!active) return;
        pantryRef.current = snapshot.pantry;
        mealPlansRef.current = snapshot.mealPlans;
        shoppingListRef.current = snapshot.shoppingList;
        wasteLogsRef.current = snapshot.wasteLogs;
        setPantry(snapshot.pantry);
        setMealPlans(snapshot.mealPlans);
        setShoppingList(snapshot.shoppingList);
        setWasteLogs(snapshot.wasteLogs);
        if (!preferencesModifiedRef.current) {
          preferencesRef.current = snapshot.preferences;
          setPreferences(snapshot.preferences);
        }
        setStorageMode(snapshot.storageMode);
      })
      .catch((err) => {
        if (!active) return;
        setStorageError(
          err instanceof Error ? err.message : 'Unable to load local EcoPlate data.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    loadPromiseRef.current = loadPromise;
    return () => {
      active = false;
    };
  }, []);

  const enqueueMutation = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = async () => {
      if (loadPromiseRef.current) {
        await loadPromiseRef.current;
      }
      return task();
    };
    const next = writeQueueRef.current.then(run, run);
    writeQueueRef.current = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }, []);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const persistWithRollback = useCallback(async (action: () => Promise<void>, rollback: () => void) => {
    try {
      setStorageError(null);
      await action();
    } catch (err) {
      rollback();
      const message =
        err instanceof Error ? err.message : 'Failed to save changes to local browser storage.';
      setStorageError(message);
      throw err;
    }
  }, []);

  const addPantryItems = useCallback(
    (inputs: Array<Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>>) =>
      enqueueMutation(async () => {
        if (inputs.length === 0) return;
        const now = new Date().toISOString();
        const created: PantryItem[] = inputs.map((input) => ({
          ...input,
          id: createId('pantry'),
          createdAt: now,
          updatedAt: now,
        }));
        const prev = pantryRef.current;
        const updated = [...created, ...prev];
        pantryRef.current = updated;
        setPantry(updated);

        await persistWithRollback(
          () => storageService.savePantry(updated),
          () => {
            pantryRef.current = prev;
            setPantry(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const addPantryItem = useCallback(
    (input: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>) => addPantryItems([input]),
    [addPantryItems]
  );

  const updatePantryItem = useCallback(
    (id: string, patch: Partial<Omit<PantryItem, 'id' | 'createdAt'>>) =>
      enqueueMutation(async () => {
        const now = new Date().toISOString();
        const prev = pantryRef.current;
        const updated = prev.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: now } : item
        );
        pantryRef.current = updated;
        setPantry(updated);

        await persistWithRollback(
          () => storageService.savePantry(updated),
          () => {
            pantryRef.current = prev;
            setPantry(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const deletePantryItem = useCallback(
    (id: string) =>
      enqueueMutation(async () => {
        const prev = pantryRef.current;
        const updated = prev.filter((item) => item.id !== id);
        pantryRef.current = updated;
        setPantry(updated);

        await persistWithRollback(
          () => storageService.savePantry(updated),
          () => {
            pantryRef.current = prev;
            setPantry(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const recordPantryOutcome = useCallback(
    (id: string, outcome: WasteOutcome) =>
      enqueueMutation(async () => {
        const prevPantry = pantryRef.current;
        const prevLogs = wasteLogsRef.current;
        const target = prevPantry.find((item) => item.id === id);
        if (!target) return;

        const { status } = classifyExpiry(
          target.expiryDate,
          preferencesRef.current.useSoonDaysThreshold
        );
        const rescuedFromExpiry =
          outcome === 'saved' && (status === 'Use Soon' || status === 'Expiring Today');

        const normalizedKg = toApproximateKg(target.quantity, target.unit);
        const log: WasteLogEntry = {
          id: createId('log'),
          itemName: target.name,
          category: target.category,
          quantity: target.quantity,
          unit: target.unit,
          normalizedKg,
          outcome,
          rescuedFromExpiry,
          estimatedCo2eKg: estimateCo2eKg(normalizedKg, target.category),
          date: toLocalDateString(),
          source: 'user',
          notes:
            outcome === 'saved'
              ? rescuedFromExpiry
                ? 'Rescued from expiry before spoilage'
                : 'Logged as consumed from pantry'
              : 'Logged as discarded from pantry',
          createdAt: new Date().toISOString(),
        };

        const updatedPantry = prevPantry.filter((item) => item.id !== id);
        const updatedLogs = [log, ...prevLogs];
        pantryRef.current = updatedPantry;
        wasteLogsRef.current = updatedLogs;
        setPantry(updatedPantry);
        setWasteLogs(updatedLogs);

        await persistWithRollback(
          () =>
            Promise.all([
              storageService.savePantry(updatedPantry),
              storageService.saveWasteLogs(updatedLogs),
            ]).then(() => undefined),
          () => {
            pantryRef.current = prevPantry;
            wasteLogsRef.current = prevLogs;
            setPantry(prevPantry);
            setWasteLogs(prevLogs);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const upsertMealPlan = useCallback(
    (entry: Omit<PlannedMealEntry, 'id'> & { id?: string }) =>
      enqueueMutation(async () => {
        const next: PlannedMealEntry = {
          ...entry,
          id: entry.id ?? createId('meal'),
        };
        const prev = mealPlansRef.current;
        const exists = prev.some((m) => m.id === next.id);
        const updated = exists ? prev.map((m) => (m.id === next.id ? next : m)) : [...prev, next];
        mealPlansRef.current = updated;
        setMealPlans(updated);

        await persistWithRollback(
          () => storageService.saveMealPlans(updated),
          () => {
            mealPlansRef.current = prev;
            setMealPlans(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const removeMealPlan = useCallback(
    (id: string) =>
      enqueueMutation(async () => {
        const prev = mealPlansRef.current;
        const updated = prev.filter((m) => m.id !== id);
        mealPlansRef.current = updated;
        setMealPlans(updated);

        await persistWithRollback(
          () => storageService.saveMealPlans(updated),
          () => {
            mealPlansRef.current = prev;
            setMealPlans(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const addShoppingItems = useCallback(
    (items: Array<Omit<ShoppingListItem, 'id' | 'createdAt'>>) =>
      enqueueMutation(async () => {
        if (items.length === 0) return;
        const now = new Date().toISOString();
        const created: ShoppingListItem[] = items.map((item) => ({
          ...item,
          id: createId('shop'),
          createdAt: now,
        }));
        const prev = shoppingListRef.current;
        const updated = [...created, ...prev];
        shoppingListRef.current = updated;
        setShoppingList(updated);

        await persistWithRollback(
          () => storageService.saveShoppingList(updated),
          () => {
            shoppingListRef.current = prev;
            setShoppingList(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const updateShoppingItem = useCallback(
    (id: string, patch: Partial<ShoppingListItem>) =>
      enqueueMutation(async () => {
        const prev = shoppingListRef.current;
        const updated = prev.map((item) => (item.id === id ? { ...item, ...patch } : item));
        shoppingListRef.current = updated;
        setShoppingList(updated);

        await persistWithRollback(
          () => storageService.saveShoppingList(updated),
          () => {
            shoppingListRef.current = prev;
            setShoppingList(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const removeShoppingItem = useCallback(
    (id: string) =>
      enqueueMutation(async () => {
        const prev = shoppingListRef.current;
        const updated = prev.filter((item) => item.id !== id);
        shoppingListRef.current = updated;
        setShoppingList(updated);

        await persistWithRollback(
          () => storageService.saveShoppingList(updated),
          () => {
            shoppingListRef.current = prev;
            setShoppingList(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const clearPurchasedShoppingItems = useCallback(
    () =>
      enqueueMutation(async () => {
        const prev = shoppingListRef.current;
        const updated = prev.filter((item) => !item.purchased);
        shoppingListRef.current = updated;
        setShoppingList(updated);

        await persistWithRollback(
          () => storageService.saveShoppingList(updated),
          () => {
            shoppingListRef.current = prev;
            setShoppingList(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const addWasteLog = useCallback(
    (input: {
      itemName: string;
      category: IngredientCategory;
      quantity: number;
      unit: MeasurementUnit;
      outcome: WasteOutcome;
      rescuedFromExpiry?: boolean;
      date?: string;
      notes?: string;
    }) =>
      enqueueMutation(async () => {
        const normalizedKg = toApproximateKg(input.quantity, input.unit);
        const entry: WasteLogEntry = {
          id: createId('log'),
          itemName: input.itemName.trim(),
          category: input.category,
          quantity: input.quantity,
          unit: input.unit,
          normalizedKg,
          outcome: input.outcome,
          rescuedFromExpiry:
            input.outcome === 'saved' ? Boolean(input.rescuedFromExpiry) : undefined,
          estimatedCo2eKg: estimateCo2eKg(normalizedKg, input.category),
          date: input.date ?? toLocalDateString(),
          source: 'user',
          notes: input.notes?.trim() || undefined,
          createdAt: new Date().toISOString(),
        };
        const prev = wasteLogsRef.current;
        const updated = [entry, ...prev];
        wasteLogsRef.current = updated;
        setWasteLogs(updated);

        await persistWithRollback(
          () => storageService.saveWasteLogs(updated),
          () => {
            wasteLogsRef.current = prev;
            setWasteLogs(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const deleteWasteLog = useCallback(
    (id: string) =>
      enqueueMutation(async () => {
        const prev = wasteLogsRef.current;
        const updated = prev.filter((entry) => entry.id !== id);
        wasteLogsRef.current = updated;
        setWasteLogs(updated);

        await persistWithRollback(
          () => storageService.saveWasteLogs(updated),
          () => {
            wasteLogsRef.current = prev;
            setWasteLogs(prev);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    preferencesModifiedRef.current = true;
    const next = storageService.savePreferences({ ...preferencesRef.current, ...patch });
    preferencesRef.current = next;
    setPreferences(next);
  }, []);

  const loadSampleData = useCallback(
    () =>
      enqueueMutation(async () => {
        const sample = buildSampleDataset();
        const prevPantry = pantryRef.current;
        const prevMeals = mealPlansRef.current;
        const prevShop = shoppingListRef.current;
        const prevLogs = wasteLogsRef.current;
        const prevPrefs = preferencesRef.current;

        const mergedPantry = [
          ...prevPantry.filter((p) => !p.id.startsWith('sample_')),
          ...sample.pantry,
        ];
        const mergedMeals = [
          ...prevMeals.filter((m) => !m.id.startsWith('sample_')),
          ...sample.mealPlans,
        ];
        const mergedShop = [
          ...prevShop.filter((s) => !s.id.startsWith('sample_')),
          ...sample.shoppingList,
        ];
        const mergedLogs = [
          ...prevLogs.filter((w) => w.source !== 'sample'),
          ...sample.wasteLogs,
        ];

        pantryRef.current = mergedPantry;
        mealPlansRef.current = mergedMeals;
        shoppingListRef.current = mergedShop;
        wasteLogsRef.current = mergedLogs;
        setPantry(mergedPantry);
        setMealPlans(mergedMeals);
        setShoppingList(mergedShop);
        setWasteLogs(mergedLogs);

        preferencesModifiedRef.current = true;
        const nextPrefs = storageService.savePreferences({ ...prevPrefs, sampleDataLoaded: true });
        preferencesRef.current = nextPrefs;
        setPreferences(nextPrefs);

        await persistWithRollback(
          () =>
            Promise.all([
              storageService.savePantry(mergedPantry),
              storageService.saveMealPlans(mergedMeals),
              storageService.saveShoppingList(mergedShop),
              storageService.saveWasteLogs(mergedLogs),
            ]).then(() => undefined),
          () => {
            pantryRef.current = prevPantry;
            mealPlansRef.current = prevMeals;
            shoppingListRef.current = prevShop;
            wasteLogsRef.current = prevLogs;
            preferencesRef.current = storageService.savePreferences(prevPrefs);
            setPantry(prevPantry);
            setMealPlans(prevMeals);
            setShoppingList(prevShop);
            setWasteLogs(prevLogs);
            setPreferences(prevPrefs);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const clearSampleData = useCallback(
    () =>
      enqueueMutation(async () => {
        const prevPantry = pantryRef.current;
        const prevMeals = mealPlansRef.current;
        const prevShop = shoppingListRef.current;
        const prevLogs = wasteLogsRef.current;
        const prevPrefs = preferencesRef.current;

        const nextPantry = prevPantry.filter((p) => !p.id.startsWith('sample_'));
        const nextMeals = prevMeals.filter((m) => !m.id.startsWith('sample_'));
        const nextShop = prevShop.filter((s) => !s.id.startsWith('sample_'));
        const nextLogs = prevLogs.filter((w) => w.source !== 'sample');

        pantryRef.current = nextPantry;
        mealPlansRef.current = nextMeals;
        shoppingListRef.current = nextShop;
        wasteLogsRef.current = nextLogs;
        setPantry(nextPantry);
        setMealPlans(nextMeals);
        setShoppingList(nextShop);
        setWasteLogs(nextLogs);

        const nextPrefs = storageService.savePreferences({
          ...prevPrefs,
          sampleDataLoaded: false,
        });
        preferencesRef.current = nextPrefs;
        setPreferences(nextPrefs);

        await persistWithRollback(
          () =>
            Promise.all([
              storageService.savePantry(nextPantry),
              storageService.saveMealPlans(nextMeals),
              storageService.saveShoppingList(nextShop),
              storageService.saveWasteLogs(nextLogs),
            ]).then(() => undefined),
          () => {
            pantryRef.current = prevPantry;
            mealPlansRef.current = prevMeals;
            shoppingListRef.current = prevShop;
            wasteLogsRef.current = prevLogs;
            preferencesRef.current = storageService.savePreferences(prevPrefs);
            setPantry(prevPantry);
            setMealPlans(prevMeals);
            setShoppingList(prevShop);
            setWasteLogs(prevLogs);
            setPreferences(prevPrefs);
          }
        );
      }),
    [enqueueMutation, persistWithRollback]
  );

  const exportAllData = useCallback(
    () =>
      enqueueMutation(async () => {
        const snapshot = await storageService.exportSnapshot();
        return {
          ...snapshot,
          preferences: preferencesRef.current,
        };
      }),
    [enqueueMutation]
  );

  const importAllData = useCallback(
    (rawJson: string): Promise<{ ok: boolean; error?: string }> =>
      enqueueMutation(async () => {
        const check = validateImportPayload(rawJson);
        if (!check.valid || !check.payload) {
          return { ok: false, error: check.error ?? 'Invalid backup file.' };
        }
        try {
          const snapshot = await storageService.importSnapshot(check.payload);
          pantryRef.current = snapshot.pantry;
          mealPlansRef.current = snapshot.mealPlans;
          shoppingListRef.current = snapshot.shoppingList;
          wasteLogsRef.current = snapshot.wasteLogs;
          preferencesModifiedRef.current = true;
          preferencesRef.current = snapshot.preferences;

          setPantry(snapshot.pantry);
          setMealPlans(snapshot.mealPlans);
          setShoppingList(snapshot.shoppingList);
          setWasteLogs(snapshot.wasteLogs);
          setPreferences(snapshot.preferences);
          setStorageError(null);
          return { ok: true };
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Failed to write imported backup.';
          setStorageError(message);
          return { ok: false, error: message };
        }
      }),
    [enqueueMutation]
  );

  const resetAllData = useCallback(
    () =>
      enqueueMutation(async () => {
        await storageService.resetAll();
        const nextPrefs = storageService.savePreferences({
          ...preferencesRef.current,
          sampleDataLoaded: false,
        });
        pantryRef.current = [];
        mealPlansRef.current = [];
        shoppingListRef.current = [];
        wasteLogsRef.current = [];
        preferencesModifiedRef.current = true;
        preferencesRef.current = nextPrefs;

        setPantry([]);
        setMealPlans([]);
        setShoppingList([]);
        setWasteLogs([]);
        setPreferences(nextPrefs);
        setStorageError(null);
      }),
    [enqueueMutation]
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      loading,
      storageMode,
      storageError,
      clearStorageError,
      pantry,
      mealPlans,
      shoppingList,
      wasteLogs,
      preferences,
      addPantryItem,
      addPantryItems,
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
      storageError,
      clearStorageError,
      pantry,
      mealPlans,
      shoppingList,
      wasteLogs,
      preferences,
      addPantryItem,
      addPantryItems,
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