import { DB_NAME, STORAGE_SCHEMA_VERSION } from '@/constants';
import {
  EcoPlateExportPayload,
  PantryItem,
  PlannedMealEntry,
  ShoppingListItem,
  UserPreferences,
  WasteLogEntry,
} from '@/types';
import {
  sanitizeMealPlans,
  sanitizePantryItems,
  sanitizeShoppingList,
  sanitizeWasteLogs,
} from '@/services/storage/dataTransfer';
import { extractLegacyPantryItems, markLegacyMigrated } from '@/services/storage/legacyMigration';
import { loadPreferences, savePreferences } from '@/services/storage/preferencesStorage';

const STORE_NAMES = {
  PANTRY: 'pantry',
  MEAL_PLANS: 'mealPlans',
  SHOPPING_LIST: 'shoppingList',
  WASTE_LOGS: 'wasteLogs',
  META: 'meta',
} as const;

type StoreName = (typeof STORE_NAMES)[keyof typeof STORE_NAMES];

export interface EcoPlateSnapshot {
  pantry: PantryItem[];
  mealPlans: PlannedMealEntry[];
  shoppingList: ShoppingListItem[];
  wasteLogs: WasteLogEntry[];
  preferences: UserPreferences;
  storageMode: 'indexeddb' | 'fallback';
}

const FALLBACK_KEY = 'ecoplate_fallback_snapshot_v1';

function isIndexedDbSupported(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, STORAGE_SCHEMA_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      const oldVersion = event.oldVersion;

      if (oldVersion < 1) {
        if (!db.objectStoreNames.contains(STORE_NAMES.PANTRY)) {
          db.createObjectStore(STORE_NAMES.PANTRY, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.MEAL_PLANS)) {
          db.createObjectStore(STORE_NAMES.MEAL_PLANS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.SHOPPING_LIST)) {
          db.createObjectStore(STORE_NAMES.SHOPPING_LIST, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.WASTE_LOGS)) {
          db.createObjectStore(STORE_NAMES.WASTE_LOGS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.META)) {
          db.createObjectStore(STORE_NAMES.META, { keyPath: 'key' });
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readAllFromStore<T>(db: IDBDatabase, storeName: StoreName): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading store ${storeName}`));
  });
}

function replaceStoreItems<T>(db: IDBDatabase, storeName: StoreName, items: T[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed writing store ${storeName}`));
  });
}

function readFallbackSnapshot(): Omit<EcoPlateSnapshot, 'preferences' | 'storageMode'> {
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (!raw) {
      return { pantry: [], mealPlans: [], shoppingList: [], wasteLogs: [] };
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      pantry: sanitizePantryItems(parsed.pantry),
      mealPlans: sanitizeMealPlans(parsed.mealPlans),
      shoppingList: sanitizeShoppingList(parsed.shoppingList),
      wasteLogs: sanitizeWasteLogs(parsed.wasteLogs),
    };
  } catch {
    return { pantry: [], mealPlans: [], shoppingList: [], wasteLogs: [] };
  }
}

function writeFallbackSnapshot(data: {
  pantry: PantryItem[];
  mealPlans: PlannedMealEntry[];
  shoppingList: ShoppingListItem[];
  wasteLogs: WasteLogEntry[];
}): void {
  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const storageService = {
  async loadAll(): Promise<EcoPlateSnapshot> {
    const preferences = loadPreferences();

    if (!isIndexedDbSupported()) {
      const fb = readFallbackSnapshot();
      const legacyItems = extractLegacyPantryItems();
      if (legacyItems.length > 0 && fb.pantry.length === 0) {
        fb.pantry = legacyItems;
        writeFallbackSnapshot(fb);
        markLegacyMigrated();
      }
      return { ...fb, preferences, storageMode: 'fallback' };
    }

    let db: IDBDatabase | null = null;
    try {
      db = await openDatabase();
      const [rawPantry, rawMeals, rawShopping, rawWaste] = await Promise.all([
        readAllFromStore<unknown>(db, STORE_NAMES.PANTRY),
        readAllFromStore<unknown>(db, STORE_NAMES.MEAL_PLANS),
        readAllFromStore<unknown>(db, STORE_NAMES.SHOPPING_LIST),
        readAllFromStore<unknown>(db, STORE_NAMES.WASTE_LOGS),
      ]);

      let pantry = sanitizePantryItems(rawPantry);
      const mealPlans = sanitizeMealPlans(rawMeals);
      const shoppingList = sanitizeShoppingList(rawShopping);
      const wasteLogs = sanitizeWasteLogs(rawWaste);

      // Migrate legacy zp_pantry if present and DB pantry is empty
      const legacyItems = extractLegacyPantryItems();
      if (legacyItems.length > 0 && pantry.length === 0) {
        pantry = legacyItems;
        await replaceStoreItems(db, STORE_NAMES.PANTRY, pantry);
        markLegacyMigrated();
      } else if (legacyItems.length > 0) {
        markLegacyMigrated();
      }

      await replaceStoreItems(db, STORE_NAMES.META, [
        { key: 'schemaVersion', value: STORAGE_SCHEMA_VERSION, updatedAt: new Date().toISOString() },
      ]);

      return {
        pantry,
        mealPlans,
        shoppingList,
        wasteLogs,
        preferences,
        storageMode: 'indexeddb',
      };
    } catch {
      const fb = readFallbackSnapshot();
      return { ...fb, preferences, storageMode: 'fallback' };
    } finally {
      db?.close();
    }
  },

  async savePantry(items: PantryItem[]): Promise<void> {
    const clean = sanitizePantryItems(items);
    if (!isIndexedDbSupported()) {
      const fb = readFallbackSnapshot();
      writeFallbackSnapshot({ ...fb, pantry: clean });
      return;
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDatabase();
      await replaceStoreItems(db, STORE_NAMES.PANTRY, clean);
    } finally {
      db?.close();
    }
  },

  async saveMealPlans(items: PlannedMealEntry[]): Promise<void> {
    const clean = sanitizeMealPlans(items);
    if (!isIndexedDbSupported()) {
      const fb = readFallbackSnapshot();
      writeFallbackSnapshot({ ...fb, mealPlans: clean });
      return;
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDatabase();
      await replaceStoreItems(db, STORE_NAMES.MEAL_PLANS, clean);
    } finally {
      db?.close();
    }
  },

  async saveShoppingList(items: ShoppingListItem[]): Promise<void> {
    const clean = sanitizeShoppingList(items);
    if (!isIndexedDbSupported()) {
      const fb = readFallbackSnapshot();
      writeFallbackSnapshot({ ...fb, shoppingList: clean });
      return;
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDatabase();
      await replaceStoreItems(db, STORE_NAMES.SHOPPING_LIST, clean);
    } finally {
      db?.close();
    }
  },

  async saveWasteLogs(items: WasteLogEntry[]): Promise<void> {
    const clean = sanitizeWasteLogs(items);
    if (!isIndexedDbSupported()) {
      const fb = readFallbackSnapshot();
      writeFallbackSnapshot({ ...fb, wasteLogs: clean });
      return;
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDatabase();
      await replaceStoreItems(db, STORE_NAMES.WASTE_LOGS, clean);
    } finally {
      db?.close();
    }
  },

  savePreferences(prefs: UserPreferences): UserPreferences {
    return savePreferences(prefs);
  },

  async exportSnapshot(): Promise<EcoPlateExportPayload> {
    const snapshot = await storageService.loadAll();
    return {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      app: 'EcoPlate',
      preferences: snapshot.preferences,
      pantry: snapshot.pantry,
      mealPlans: snapshot.mealPlans,
      shoppingList: snapshot.shoppingList,
      wasteLogs: snapshot.wasteLogs,
    };
  },

  async importSnapshot(payload: EcoPlateExportPayload): Promise<EcoPlateSnapshot> {
    const prefs = savePreferences(payload.preferences);
    await Promise.all([
      storageService.savePantry(payload.pantry),
      storageService.saveMealPlans(payload.mealPlans),
      storageService.saveShoppingList(payload.shoppingList),
      storageService.saveWasteLogs(payload.wasteLogs),
    ]);
    return {
      pantry: payload.pantry,
      mealPlans: payload.mealPlans,
      shoppingList: payload.shoppingList,
      wasteLogs: payload.wasteLogs,
      preferences: prefs,
      storageMode: isIndexedDbSupported() ? 'indexeddb' : 'fallback',
    };
  },

  async resetAll(): Promise<void> {
    await Promise.all([
      storageService.savePantry([]),
      storageService.saveMealPlans([]),
      storageService.saveShoppingList([]),
      storageService.saveWasteLogs([]),
    ]);
    try {
      window.localStorage.removeItem(FALLBACK_KEY);
    } catch {
      // Ignore
    }
  },
};