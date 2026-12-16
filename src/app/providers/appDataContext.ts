import { createContext } from 'react';
import {
  EcoPlateExportPayload,
  IngredientCategory,
  MeasurementUnit,
  PantryItem,
  PlannedMealEntry,
  ShoppingListItem,
  UserPreferences,
  WasteLogEntry,
  WasteOutcome,
} from '@/types';

export interface AppDataContextValue {
  loading: boolean;
  storageMode: 'indexeddb' | 'fallback';
  storageError: string | null;
  clearStorageError: () => void;
  pantry: PantryItem[];
  mealPlans: PlannedMealEntry[];
  shoppingList: ShoppingListItem[];
  wasteLogs: WasteLogEntry[];
  preferences: UserPreferences;
  addPantryItem: (item: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  addPantryItems: (items: Array<Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  updatePantryItem: (id: string, patch: Partial<Omit<PantryItem, 'id' | 'createdAt'>>) => Promise<void>;
  deletePantryItem: (id: string) => Promise<void>;
  recordPantryOutcome: (id: string, outcome: WasteOutcome) => Promise<void>;
  upsertMealPlan: (entry: Omit<PlannedMealEntry, 'id'> & { id?: string }) => Promise<void>;
  removeMealPlan: (id: string) => Promise<void>;
  addShoppingItems: (items: Array<Omit<ShoppingListItem, 'id' | 'createdAt'>>) => Promise<void>;
  updateShoppingItem: (id: string, patch: Partial<ShoppingListItem>) => Promise<void>;
  removeShoppingItem: (id: string) => Promise<void>;
  clearPurchasedShoppingItems: () => Promise<void>;
  addWasteLog: (input: {
    itemName: string;
    category: IngredientCategory;
    quantity: number;
    unit: MeasurementUnit;
    outcome: WasteOutcome;
    rescuedFromExpiry?: boolean;
    date?: string;
    notes?: string;
  }) => Promise<void>;
  deleteWasteLog: (id: string) => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  loadSampleData: () => Promise<void>;
  clearSampleData: () => Promise<void>;
  exportAllData: () => Promise<EcoPlateExportPayload>;
  importAllData: (rawJson: string) => Promise<{ ok: boolean; error?: string }>;
  resetAllData: () => Promise<void>;
}

export const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);