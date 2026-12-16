import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { MEAL_SLOTS, WEEKDAY_LABELS } from '@/constants';
import { CURATED_RECIPES } from '@/data/recipes';
import { useAppData } from '@/hooks/useAppData';
import { enrichPantryWithExpiry } from '@/services/inventory/expiryService';
import { matchRecipesToPantry } from '@/services/recipes/recipeMatcher';
import { generateShoppingListFromMeals } from '@/services/planner/shoppingGenerator';
import { DayOfWeek, MealSlot, PlannedMealEntry, ShoppingListItem } from '@/types';
import {
  addDaysToDateString,
  formatDisplayDate,
  formatShortDayDate,
  getWeekStartDate,
  toLocalDateString,
} from '@/utils/date';
import { PageHeader } from '@/components/common/PageHeader';
import { MealSlotModal } from '@/components/planner/MealSlotModal';
import { ShoppingListPanel } from '@/components/planner/ShoppingListPanel';

const PlannerPage: React.FC = () => {
  const {
    loading,
    pantry,
    mealPlans,
    shoppingList,
    preferences,
    upsertMealPlan,
    removeMealPlan,
    addShoppingItems,
    updateShoppingItem,
    removeShoppingItem,
    clearPurchasedShoppingItems,
    addPantryItems,
  } = useAppData();

  const [weekStartDate, setWeekStartDate] = useState(() => getWeekStartDate());
  const [activeView, setActiveView] = useState<'planner' | 'shopping'>('planner');
  const [modalState, setModalState] = useState<{
    open: boolean;
    dayIndex: DayOfWeek;
    slot: MealSlot;
    editingEntry: PlannedMealEntry | null;
  }>({
    open: false,
    dayIndex: 0,
    slot: 'Dinner',
    editingEntry: null,
  });
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);

  const enrichedPantry = useMemo(
    () => enrichPantryWithExpiry(pantry, preferences.useSoonDaysThreshold),
    [pantry, preferences.useSoonDaysThreshold]
  );

  const recipeMatches = useMemo(
    () => matchRecipesToPantry(CURATED_RECIPES, enrichedPantry),
    [enrichedPantry]
  );

  const weekMeals = useMemo(
    () => mealPlans.filter((m) => m.weekStartDate === weekStartDate),
    [mealPlans, weekStartDate]
  );

  const handleGenerateShopping = async () => {
    if (weekMeals.length === 0) {
      setGenerationNotice('Plan at least one recipe this week to generate a shopping list.');
      return;
    }
    const result = generateShoppingListFromMeals(
      weekMeals,
      CURATED_RECIPES,
      enrichedPantry,
      shoppingList
    );
    if (result.itemsToAdd.length > 0) {
      await addShoppingItems(result.itemsToAdd);
    }

    const parts: string[] = [];
    parts.push(`Added ${result.itemsToAdd.length} missing item(s)`);
    if (result.skippedBecauseInPantry.length > 0) {
      parts.push(
        `skipped ${result.skippedBecauseInPantry.length} already covered by pantry (${result.skippedBecauseInPantry.slice(0, 3).join(', ')})`
      );
    }
    if (result.skippedBecauseAlreadyListed.length > 0) {
      parts.push(`${result.skippedBecauseAlreadyListed.length} already on list`);
    }
    setGenerationNotice(parts.join('; ') + '.');
    setActiveView('shopping');
  };

  const handleMovePurchasedToPantry = async (purchased: ShoppingListItem[]) => {
    if (purchased.length === 0) return;
    const today = toLocalDateString();
    const defaultExpiry = addDaysToDateString(today, 7);

    await addPantryItems(
      purchased.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        category: item.category,
        purchaseDate: today,
        expiryDate: defaultExpiry,
        notes: 'Added from shopping list',
      }))
    );
    await clearPurchasedShoppingItems();
    setGenerationNotice(`Moved ${purchased.length} purchased item(s) to your pantry.`);
  };

  const unpurchasedCount = shoppingList.filter((i) => !i.purchased).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Meal Planning & Smart Shopping"
        title="Weekly Meal Planner"
        description="Schedule breakfast, lunch, and dinner across weeks and generate a pantry-aware shopping list that skips ingredients you already have."
        actions={
          <div className="inline-flex rounded-xl border border-forest/15 bg-white p-1 dark:border-white/10 dark:bg-[#17291F]">
            <button
              type="button"
              onClick={() => setActiveView('planner')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeView === 'planner'
                  ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                  : 'text-forest-dark/75 hover:bg-sand dark:text-cream/75 dark:hover:bg-white/10'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Weekly Grid ({weekMeals.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveView('shopping')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeView === 'shopping'
                  ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                  : 'text-forest-dark/75 hover:bg-sand dark:text-cream/75 dark:hover:bg-white/10'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              Shopping List ({unpurchasedCount})
            </button>
          </div>
        }
      />

      {generationNotice ? (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-forest/20 bg-sprout/60 px-4 py-3 text-sm text-forest-dark dark:border-lime/25 dark:bg-forest/40 dark:text-cream"
        >
          <span>{generationNotice}</span>
          <button
            type="button"
            onClick={() => setGenerationNotice(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading meal planner">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
          ))}
        </div>
      ) : activeView === 'shopping' ? (
        <ShoppingListPanel
          items={shoppingList}
          onAddItems={addShoppingItems}
          onUpdateItem={updateShoppingItem}
          onRemoveItem={removeShoppingItem}
          onClearPurchased={clearPurchasedShoppingItems}
          onMovePurchasedToPantry={handleMovePurchasedToPantry}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/15 bg-white p-4 dark:border-white/10 dark:bg-[#17291F]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Previous week"
                onClick={() => setWeekStartDate((prev) => addDaysToDateString(prev, -7))}
                className="rounded-xl border border-forest/15 p-2 text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="px-2">
                <p className="text-xs text-forest-dark/60 dark:text-cream/60">Week of</p>
                <p className="font-serif text-lg text-forest-dark dark:text-cream">
                  {formatDisplayDate(weekStartDate)} –{' '}
                  {formatDisplayDate(addDaysToDateString(weekStartDate, 6))}
                </p>
              </div>
              <button
                type="button"
                aria-label="Next week"
                onClick={() => setWeekStartDate((prev) => addDaysToDateString(prev, 7))}
                className="rounded-xl border border-forest/15 p-2 text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setWeekStartDate(getWeekStartDate())}
                className="ml-1 rounded-xl border border-forest/15 px-3 py-1.5 text-xs font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
              >
                Current Week
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleGenerateShopping()}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Generate Shopping List
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {WEEKDAY_LABELS.map((dayLabel, idx) => {
              const dayIndex = idx as DayOfWeek;
              return (
                <section
                  key={dayLabel}
                  className="flex flex-col rounded-2xl border border-forest/15 bg-white p-4 dark:border-white/10 dark:bg-[#17291F]"
                >
                  <div className="border-b border-forest/10 pb-2.5 dark:border-white/10">
                    <h2 className="font-serif text-lg text-forest-dark dark:text-cream">
                      {dayLabel}
                    </h2>
                    <p className="font-mono text-[11px] text-forest-dark/60 dark:text-cream/60">
                      {formatShortDayDate(weekStartDate, idx)}
                    </p>
                  </div>

                  <div className="mt-3 flex-1 space-y-2.5">
                    {MEAL_SLOTS.map((slot) => {
                      const planned = weekMeals.filter(
                        (m) => m.dayIndex === dayIndex && m.slot === slot
                      );
                      return (
                        <div
                          key={slot}
                          className="rounded-xl bg-cream/70 p-2.5 dark:bg-[#101C15]/80"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sage dark:text-leaf">
                              {slot}
                            </span>
                            <button
                              type="button"
                              aria-label={`Add ${slot} for ${dayLabel}`}
                              onClick={() =>
                                setModalState({
                                  open: true,
                                  dayIndex,
                                  slot,
                                  editingEntry: null,
                                })
                              }
                              className="rounded-md p-1 text-forest transition hover:bg-sprout dark:text-lime dark:hover:bg-forest/50"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          {planned.length === 0 ? (
                            <p className="mt-1 text-[11px] text-forest-dark/45 dark:text-cream/45">
                              No meal planned
                            </p>
                          ) : (
                            <div className="mt-1.5 space-y-1.5">
                              {planned.map((entry) => (
                                <button
                                  key={entry.id}
                                  type="button"
                                  onClick={() =>
                                    setModalState({
                                      open: true,
                                      dayIndex,
                                      slot,
                                      editingEntry: entry,
                                    })
                                  }
                                  className="w-full rounded-lg border border-forest/15 bg-white px-2.5 py-1.5 text-left transition hover:border-forest dark:border-white/10 dark:bg-[#17291F] dark:hover:border-lime"
                                >
                                  <p className="line-clamp-2 text-xs font-semibold text-forest-dark dark:text-cream">
                                    {entry.customTitle}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-forest-dark/60 dark:text-cream/60">
                                    {entry.servings} serving(s)
                                  </p>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      <MealSlotModal
        open={modalState.open}
        weekStartDate={weekStartDate}
        dayIndex={modalState.dayIndex}
        slot={modalState.slot}
        editingEntry={modalState.editingEntry}
        recipeMatches={recipeMatches}
        defaultServings={preferences.defaultHouseholdServings}
        onClose={() => setModalState((prev) => ({ ...prev, open: false, editingEntry: null }))}
        onSave={upsertMealPlan}
        onDelete={removeMealPlan}
      />
    </div>
  );
};

export default PlannerPage;