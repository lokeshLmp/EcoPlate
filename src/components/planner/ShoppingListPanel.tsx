import React, { useId, useMemo, useState } from 'react';
import { Check, PackagePlus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { INGREDIENT_CATEGORIES, MEASUREMENT_UNITS } from '@/constants';
import { IngredientCategory, MeasurementUnit, ShoppingListItem } from '@/types';
import { addDaysToDateString, toLocalDateString } from '@/utils/date';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/common/Badge';
import { DraftNumberInput } from '@/components/common/DraftNumberInput';

interface ShoppingListPanelProps {
  items: ShoppingListItem[];
  onAddItems: (items: Array<Omit<ShoppingListItem, 'id' | 'createdAt'>>) => Promise<void>;
  onUpdateItem: (id: string, patch: Partial<ShoppingListItem>) => Promise<void>;
  onRemoveItem: (id: string) => Promise<void>;
  onClearPurchased: () => Promise<void>;
  onMovePurchasedToPantry: (items: ShoppingListItem[]) => Promise<void>;
}

export const ShoppingListPanel: React.FC<ShoppingListPanelProps> = ({
  items,
  onAddItems,
  onUpdateItem,
  onRemoveItem,
  onClearPurchased,
  onMovePurchasedToPantry,
}) => {
  const formId = useId();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<MeasurementUnit>('pcs');
  const [category, setCategory] = useState<IngredientCategory>('Produce');
  const [error, setError] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<IngredientCategory, ShoppingListItem[]>();
    for (const item of items) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [items]);

  const purchasedItems = useMemo(() => items.filter((i) => i.purchased), [items]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const num = Number(quantity);
    if (!trimmed) {
      setError('Enter an item name.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    setError(null);
    await onAddItems([
      {
        name: trimmed,
        quantity: num,
        unit,
        category,
        purchased: false,
        source: 'manual',
      },
    ]);
    setName('');
    setQuantity('1');
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-forest/15 bg-white p-4 dark:border-white/10 dark:bg-[#17291F]"
      >
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor={`${formId}-name`} className="sr-only">
              Item name
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Add item (e.g. Lemons, Olive Oil)"
              className="w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${formId}-qty`} className="sr-only">
              Quantity
            </label>
            <input
              id={`${formId}-qty`}
              type="number"
              min="0.01"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${formId}-unit`} className="sr-only">
              Unit
            </label>
            <select
              id={`${formId}-unit`}
              value={unit}
              onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
              className="w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              {MEASUREMENT_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${formId}-cat`} className="sr-only">
              Category
            </label>
            <select
              id={`${formId}-cat`}
              value={category}
              onChange={(e) => setCategory(e.target.value as IngredientCategory)}
              className="w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              {INGREDIENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              aria-label="Add item to shopping list"
              className="flex h-full w-full items-center justify-center rounded-xl bg-forest px-3 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        {error ? <p className="mt-2 text-xs text-spoil">{error}</p> : null}
      </form>

      {purchasedItems.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm dark:border-emerald-800/60 dark:bg-emerald-950/40">
          <span className="font-medium text-emerald-900 dark:text-emerald-200">
            {purchasedItems.length} item(s) marked as purchased
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void onMovePurchasedToPantry(purchasedItems).catch(() => undefined)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-1.5 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
            >
              <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Purchased to Pantry (default expiry {addDaysToDateString(toLocalDateString(), 7)})
            </button>
            <button
              type="button"
              onClick={() => void onClearPurchased().catch(() => undefined)}
              className="rounded-xl border border-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
            >
              Clear Purchased
            </button>
          </div>
        </div>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping list is empty"
          description="Add groceries manually above, or generate a pantry-aware list from your weekly meal plan."
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(([cat, catItems]) => (
            <section
              key={cat}
              className="rounded-2xl border border-forest/15 bg-white p-5 dark:border-white/10 dark:bg-[#17291F]"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-serif text-lg text-forest-dark dark:text-cream">{cat}</h3>
                <Badge variant="neutral">{catItems.length}</Badge>
              </div>
              <ul className="divide-y divide-forest/10 dark:divide-white/10">
                {catItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.purchased}
                        aria-label={`Mark ${item.name} as ${item.purchased ? 'unpurchased' : 'purchased'}`}
                        onClick={() => void onUpdateItem(item.id, { purchased: !item.purchased }).catch(() => undefined)}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                          item.purchased
                            ? 'border-forest bg-forest text-cream dark:border-lime dark:bg-lime dark:text-forest-dark'
                            : 'border-forest/30 bg-cream dark:border-white/25 dark:bg-[#101C15]'
                        }`}
                      >
                        {item.purchased ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-semibold ${
                            item.purchased
                              ? 'text-forest-dark/45 line-through dark:text-cream/45'
                              : 'text-forest-dark dark:text-cream'
                          }`}
                        >
                          {item.name}
                        </p>
                        {item.note ? (
                          <p className="truncate text-xs text-forest-dark/60 dark:text-cream/60">
                            {item.note}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <label htmlFor={`shop-qty-${item.id}`} className="sr-only">
                        Quantity for {item.name}
                      </label>
                      <DraftNumberInput
                        id={`shop-qty-${item.id}`}
                        ariaLabel={`Quantity for ${item.name}`}
                        value={item.quantity}
                        min={0.01}
                        max={100000}
                        onCommit={(nextQty) => void onUpdateItem(item.id, { quantity: nextQty }).catch(() => undefined)}
                        className="w-20 rounded-lg border border-forest/20 bg-cream/60 px-2 py-1 text-right font-mono text-xs text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
                      />
                      <span className="w-10 pt-1.5 font-mono text-xs text-forest-dark/70 dark:text-cream/70">
                        {item.unit}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name} from shopping list`}
                        onClick={() => void onRemoveItem(item.id).catch(() => undefined)}
                        className="rounded-lg p-1.5 text-spoil/80 transition hover:bg-red-50 hover:text-spoil dark:hover:bg-red-950/50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};