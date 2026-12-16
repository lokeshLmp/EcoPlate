import React, { useMemo, useState } from 'react';
import { AlertTriangle, Package, Plus, Search, Sprout } from 'lucide-react';
import { INGREDIENT_CATEGORIES } from '@/constants';
import { useAppData } from '@/hooks/useAppData';
import {
  enrichPantryWithExpiry,
  PantrySortOption,
  sortPantryItems,
  summarizeExpiry,
} from '@/services/inventory/expiryService';
import { ExpiryStatus, IngredientCategory, PantryItemWithExpiry } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ExpirySummaryBar } from '@/components/pantry/ExpirySummaryBar';
import { IngredientFormModal } from '@/components/pantry/IngredientFormModal';
import { PantryItemCard } from '@/components/pantry/PantryItemCard';

const PantryPage: React.FC = () => {
  const {
    loading,
    pantry,
    preferences,
    addPantryItem,
    updatePantryItem,
    deletePantryItem,
    recordPantryOutcome,
    loadSampleData,
  } = useAppData();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<IngredientCategory | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<ExpiryStatus | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<PantrySortOption>('expiry-asc');
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PantryItemWithExpiry | null>(null);
  const [deletingItem, setDeletingItem] = useState<PantryItemWithExpiry | null>(null);

  const enriched = useMemo(
    () => enrichPantryWithExpiry(pantry, preferences.useSoonDaysThreshold),
    [pantry, preferences.useSoonDaysThreshold]
  );

  const summary = useMemo(() => summarizeExpiry(enriched), [enriched]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = enriched.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && item.expiryStatus !== statusFilter) return false;
      if (
        query &&
        !item.name.toLowerCase().includes(query) &&
        !(item.notes ?? '').toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
    return sortPantryItems(filtered, sortBy);
  }, [enriched, searchQuery, categoryFilter, statusFilter, sortBy]);

  const urgentCount = summary.expired + summary.expiringToday;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Smart Pantry & Expiry Intelligence"
        title="Your Kitchen Inventory"
        description="Track quantities, purchase dates, and expiry windows. Log ingredients as used or discarded to record real household waste reductions."
        actions={
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream shadow-xs transition hover:bg-forest-mid disabled:opacity-60 dark:bg-lime dark:text-forest-dark"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Ingredient
          </button>
        }
      />

      {!loading && urgentCount > 0 ? (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
            <span>
              {summary.expiringToday > 0 && summary.expired > 0 ? (
                <>
                  <strong>{summary.expiringToday}</strong> item(s) expire today and{' '}
                  <strong>{summary.expired}</strong> item(s) are past their expiry date.
                </>
              ) : summary.expiringToday > 0 ? (
                <>
                  <strong>{summary.expiringToday}</strong> item(s) expire today—plan to use them
                  first.
                </>
              ) : (
                <>
                  <strong>{summary.expired}</strong> item(s) are past their expiry date—review and
                  log them.
                </>
              )}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.expiringToday > 0 ? (
              <button
                type="button"
                onClick={() => setStatusFilter('Expiring Today')}
                className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-forest-dark"
              >
                Filter Expiring Today
              </button>
            ) : null}
            {summary.expired > 0 ? (
              <button
                type="button"
                onClick={() => setStatusFilter('Expired')}
                className="rounded-lg bg-red-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 dark:bg-red-400 dark:text-forest-dark"
              >
                Filter Expired
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <ExpirySummaryBar
        summary={summary}
        activeFilter={statusFilter}
        onSelectFilter={setStatusFilter}
      />

      <div className="mb-6 grid gap-3 rounded-2xl border border-forest/15 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-white/10 dark:bg-[#17291F]">
        <div className="relative sm:col-span-2">
          <label htmlFor="pantry-search" className="sr-only">
            Search pantry ingredients
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-forest-dark/45 dark:text-cream/45"
            aria-hidden="true"
          />
          <input
            id="pantry-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ingredient name or note..."
            className="w-full rounded-xl border border-forest/20 bg-cream/60 py-2.5 pr-3.5 pl-10 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          />
        </div>

        <div>
          <label htmlFor="pantry-category-filter" className="sr-only">
            Filter by category
          </label>
          <select
            id="pantry-category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as IngredientCategory | 'ALL')}
            className="w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          >
            <option value="ALL">All Categories</option>
            {INGREDIENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pantry-sort" className="sr-only">
            Sort ingredients
          </label>
          <select
            id="pantry-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as PantrySortOption)}
            className="w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          >
            <option value="expiry-asc">Sort: Expiry Soonest</option>
            <option value="name-asc">Sort: Name (A–Z)</option>
            <option value="category-asc">Sort: Category</option>
            <option value="newest">Sort: Recently Added</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading pantry">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
          ))}
        </div>
      ) : pantry.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Your pantry is currently empty"
          description="Add ingredients you already have at home so EcoPlate can monitor expiry windows and suggest matching recipes."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Ingredient
              </button>
              <button
                type="button"
                onClick={() => void loadSampleData().catch(() => undefined)}
                className="inline-flex items-center gap-2 rounded-xl border border-forest/20 px-5 py-2.5 text-sm font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
              >
                <Sprout className="h-4 w-4" aria-hidden="true" />
                Load Sample Kitchen
              </button>
            </div>
          }
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No ingredients match your filters"
          description="Adjust your search query, category filter, or expiry status selection."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="rounded-xl border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <PantryItemCard
              key={item.id}
              item={item}
              onEdit={(target) => {
                setEditingItem(target);
                setFormOpen(true);
              }}
              onDelete={(target) => setDeletingItem(target)}
              onRecordOutcome={(id, outcome) => void recordPantryOutcome(id, outcome).catch(() => undefined)}
              onTogglePriority={(target) =>
                void updatePantryItem(target.id, { isPriority: !target.isPriority }).catch(() => undefined)
              }
            />
          ))}
        </div>
      )}

      <IngredientFormModal
        open={formOpen}
        editingItem={editingItem}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        onSubmit={async (values) => {
          if (editingItem) {
            await updatePantryItem(editingItem.id, values);
          } else {
            await addPantryItem(values);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title="Delete Ingredient"
        description={
          deletingItem
            ? `Remove "${deletingItem.name}" from your pantry without logging it as used or discarded?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeletingItem(null)}
        onConfirm={() => {
          if (deletingItem) {
            void deletePantryItem(deletingItem.id).catch(() => undefined);
          }
          setDeletingItem(null);
        }}
      />
    </div>
  );
};

export default PantryPage;