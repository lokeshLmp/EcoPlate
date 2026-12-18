import React, { useMemo, useState } from 'react';
import { CalendarDays, ShoppingBag } from 'lucide-react';
import { WEEKDAY_LABELS } from '@/constants';
import { CURATED_RECIPES } from '@/data/recipes';
import { useAppData } from '@/hooks/useAppData';
import { enrichPantryWithExpiry } from '@/services/inventory/expiryService';
import { matchRecipesToPantry } from '@/services/recipes/recipeMatcher';
import {
  generateShoppingListFromMeals,
  getMissingShoppingItemsForRecipe,
} from '@/services/planner/shoppingGenerator';
import { DayOfWeek, MealSlot, PlannedMealEntry, RecipeMatchResult, ShoppingListItem } from '@/types';
import {
  addDaysToDateString,
  getDayCalendarInfo,
  getDayOfWeekIndex,
  getWeekStartDate,
  toLocalDateString,
} from '@/utils/date';
import { PageHeader } from '@/components/common/PageHeader';
import { MealSlotModal } from '@/components/planner/MealSlotModal';
import { ShoppingListPanel } from '@/components/planner/ShoppingListPanel';
import { WeekNavigationHeader } from '@/components/planner/WeekNavigationHeader';
import { SevenDaySelector } from '@/components/planner/SevenDaySelector';
import { DailyScheduleView } from '@/components/planner/DailyScheduleView';
import { WeeklySummaryCard } from '@/components/planner/WeeklySummaryCard';
import { RecipeDetailModal } from '@/components/recipes/RecipeDetailModal';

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
  const [selectedDayIndex, setSelectedDayIndex] = useState<DayOfWeek>(() => getDayOfWeekIndex());
  const [activeView, setActiveView] = useState<'planner' | 'shopping'>('planner');
  const [viewingRecipeId, setViewingRecipeId] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    open: boolean;
    dayIndex: DayOfWeek;
    slot: MealSlot;
    editingEntry: PlannedMealEntry | null;
  }>({
    open: false,
    dayIndex: getDayOfWeekIndex(),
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

  const recipeMatchesById = useMemo(
    () => new Map(recipeMatches.map((m) => [m.recipe.id, m])),
    [recipeMatches]
  );

  const viewingRecipeMatch = useMemo(
    () => (viewingRecipeId ? recipeMatchesById.get(viewingRecipeId) ?? null : null),
    [viewingRecipeId, recipeMatchesById]
  );

  const weekMeals = useMemo(
    () => mealPlans.filter((m) => m.weekStartDate === weekStartDate),
    [mealPlans, weekStartDate]
  );

  const shoppingPreview = useMemo(
    () => generateShoppingListFromMeals(weekMeals, CURATED_RECIPES, enrichedPantry, shoppingList),
    [weekMeals, enrichedPantry, shoppingList]
  );

  const dayMetaList = useMemo(
    () => WEEKDAY_LABELS.map((_, idx) => getDayCalendarInfo(weekStartDate, idx as DayOfWeek)),
    [weekStartDate]
  );

  const mealCountsByDay = useMemo(() => {
    const counts: Record<DayOfWeek, number> = {
      0: 0,
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
    };
    for (const meal of weekMeals) {
      counts[meal.dayIndex] = (counts[meal.dayIndex] ?? 0) + 1;
    }
    return counts;
  }, [weekMeals]);

  const selectedDayMeta = dayMetaList[selectedDayIndex] ?? dayMetaList[0]!;
  const selectedDayMeals = useMemo(
    () => weekMeals.filter((m) => m.dayIndex === selectedDayIndex),
    [weekMeals, selectedDayIndex]
  );

  const handleJumpToToday = () => {
    setWeekStartDate(getWeekStartDate());
    setSelectedDayIndex(getDayOfWeekIndex());
  };

  const handleUpdateServings = async (entry: PlannedMealEntry, nextServings: number) => {
    await upsertMealPlan({
      id: entry.id,
      weekStartDate: entry.weekStartDate,
      dayIndex: entry.dayIndex,
      slot: entry.slot,
      recipeId: entry.recipeId,
      customTitle: entry.customTitle,
      servings: nextServings,
      notes: entry.notes,
    });
  };

  const handleAddMissingFromRecipeModal = async (match: RecipeMatchResult): Promise<number> => {
    const toAdd = getMissingShoppingItemsForRecipe(match, shoppingList);
    if (toAdd.length > 0) {
      await addShoppingItems(toAdd);
    }
    return toAdd.length;
  };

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
  const isCurrentWeek = weekStartDate === getWeekStartDate();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Meal Planning & Smart Shopping"
        title="Weekly Meal Planner"
        description="Schedule breakfast, lunch, and dinner day by day and generate a pantry-aware shopping list that skips ingredients you already have."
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
              Weekly Planner ({weekMeals.length})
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
        <div className="space-y-4" aria-label="Loading meal planner">
          <div className="h-20 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
          <div className="h-24 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
          <div className="h-72 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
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
        <div className="space-y-5">
          <WeekNavigationHeader
            weekStartDate={weekStartDate}
            plannedMealsCount={weekMeals.length}
            isCurrentWeek={isCurrentWeek}
            onPrevWeek={() => setWeekStartDate((prev) => addDaysToDateString(prev, -7))}
            onNextWeek={() => setWeekStartDate((prev) => addDaysToDateString(prev, 7))}
            onJumpToToday={handleJumpToToday}
            onGenerateShopping={() => void handleGenerateShopping()}
          />

          <SevenDaySelector
            days={dayMetaList}
            selectedDayIndex={selectedDayIndex}
            mealCountsByDay={mealCountsByDay}
            onSelectDay={setSelectedDayIndex}
          />

          <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
            <div className="xl:col-span-8">
              <DailyScheduleView
                selectedDay={selectedDayMeta}
                dayMeals={selectedDayMeals}
                recipeMatchesById={recipeMatchesById}
                onAddMeal={(slot) =>
                  setModalState({
                    open: true,
                    dayIndex: selectedDayIndex,
                    slot,
                    editingEntry: null,
                  })
                }
                onEditMeal={(entry) =>
                  setModalState({
                    open: true,
                    dayIndex: entry.dayIndex,
                    slot: entry.slot,
                    editingEntry: entry,
                  })
                }
                onRemoveMeal={(id) => void removeMealPlan(id)}
                onUpdateServings={(entry, nextServings) =>
                  void handleUpdateServings(entry, nextServings)
                }
                onViewRecipe={(match) => setViewingRecipeId(match.recipe.id)}
              />
            </div>

            <div className="xl:col-span-4 xl:sticky xl:top-24">
              <WeeklySummaryCard
                days={dayMetaList}
                weekMeals={weekMeals}
                selectedDayIndex={selectedDayIndex}
                shoppingPreview={shoppingPreview}
                unpurchasedShoppingCount={unpurchasedCount}
                onSelectDay={setSelectedDayIndex}
                onGenerateShopping={() => void handleGenerateShopping()}
                onOpenShoppingTab={() => setActiveView('shopping')}
              />
            </div>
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

      <RecipeDetailModal
        match={viewingRecipeMatch}
        pantryItems={enrichedPantry}
        onClose={() => setViewingRecipeId(null)}
        onAddMissingToShopping={handleAddMissingFromRecipeModal}
        onScheduleRecipe={upsertMealPlan}
      />
    </div>
  );
};

export default PlannerPage;
