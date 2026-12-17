import React from 'react';
import { ArrowRight, CheckCircle2, Coffee, MoonStar, ShoppingBag, Sun } from 'lucide-react';
import { MEAL_SLOTS } from '@/constants';
import { DayOfWeek, MealSlot, PlannedMealEntry } from '@/types';
import { DayCalendarMeta } from '@/utils/date';
import { ShoppingGenerationResult } from '@/services/planner/shoppingGenerator';
import { Badge } from '@/components/common/Badge';

interface WeeklySummaryCardProps {
  days: DayCalendarMeta[];
  weekMeals: PlannedMealEntry[];
  selectedDayIndex: DayOfWeek;
  shoppingPreview: ShoppingGenerationResult;
  unpurchasedShoppingCount: number;
  onSelectDay: (dayIndex: DayOfWeek) => void;
  onGenerateShopping: () => void;
  onOpenShoppingTab: () => void;
}

export const WeeklySummaryCard: React.FC<WeeklySummaryCardProps> = ({
  days,
  weekMeals,
  selectedDayIndex,
  shoppingPreview,
  unpurchasedShoppingCount,
  onSelectDay,
  onGenerateShopping,
  onOpenShoppingTab,
}) => {
  const slotCounts: Record<MealSlot, number> = {
    Breakfast: 0,
    Lunch: 0,
    Dinner: 0,
  };
  const slotsPerDay = new Map<DayOfWeek, Set<MealSlot>>();

  for (const meal of weekMeals) {
    slotCounts[meal.slot] = (slotCounts[meal.slot] ?? 0) + 1;
    const set = slotsPerDay.get(meal.dayIndex) ?? new Set<MealSlot>();
    set.add(meal.slot);
    slotsPerDay.set(meal.dayIndex, set);
  }

  const incompleteDays = days.filter((d) => (slotsPerDay.get(d.dayIndex)?.size ?? 0) < MEAL_SLOTS.length);
  const missingCount = shoppingPreview.itemsToAdd.length;
  const coveredCount = shoppingPreview.skippedBecauseInPantry.length;

  return (
    <aside
      aria-label="Weekly summary and shopping readiness"
      className="space-y-4 rounded-2xl border border-forest/15 bg-white p-5 dark:border-white/10 dark:bg-[#17291F]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-forest/10 pb-3 dark:border-white/10">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sage dark:text-leaf">
            Weekly Overview
          </p>
          <h3 className="font-serif text-xl text-forest-dark dark:text-cream">
            {weekMeals.length} {weekMeals.length === 1 ? 'Meal' : 'Meals'} Planned
          </h3>
        </div>
        <Badge variant={incompleteDays.length === 0 ? 'fresh' : 'neutral'}>
          {days.length - incompleteDays.length}/{days.length} full days
        </Badge>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-forest-dark/70 dark:text-cream/70">
          Meal Distribution
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-forest/10 bg-cream/70 p-2.5 text-center dark:border-white/10 dark:bg-[#101C15]/75">
            <Coffee className="mx-auto h-3.5 w-3.5 text-forest dark:text-lime" aria-hidden="true" />
            <p className="mt-1 font-mono text-base font-bold text-forest-dark dark:text-cream">
              {slotCounts.Breakfast}
            </p>
            <p className="text-[11px] text-forest-dark/65 dark:text-cream/65">Breakfast</p>
          </div>
          <div className="rounded-xl border border-forest/10 bg-cream/70 p-2.5 text-center dark:border-white/10 dark:bg-[#101C15]/75">
            <Sun className="mx-auto h-3.5 w-3.5 text-forest dark:text-lime" aria-hidden="true" />
            <p className="mt-1 font-mono text-base font-bold text-forest-dark dark:text-cream">
              {slotCounts.Lunch}
            </p>
            <p className="text-[11px] text-forest-dark/65 dark:text-cream/65">Lunch</p>
          </div>
          <div className="rounded-xl border border-forest/10 bg-cream/70 p-2.5 text-center dark:border-white/10 dark:bg-[#101C15]/75">
            <MoonStar className="mx-auto h-3.5 w-3.5 text-forest dark:text-lime" aria-hidden="true" />
            <p className="mt-1 font-mono text-base font-bold text-forest-dark dark:text-cream">
              {slotCounts.Dinner}
            </p>
            <p className="text-[11px] text-forest-dark/65 dark:text-cream/65">Dinner</p>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-dark/70 dark:text-cream/70">
            Incomplete Days ({incompleteDays.length})
          </p>
          <span className="text-[11px] text-forest-dark/55 dark:text-cream/55">
            Click to jump
          </span>
        </div>

        {incompleteDays.length === 0 ? (
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-sprout/50 px-3 py-2.5 text-xs font-medium text-forest-dark dark:bg-forest/40 dark:text-lime">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Breakfast, lunch, and dinner scheduled for all 7 days.
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {incompleteDays.map((day) => {
              const filled = slotsPerDay.get(day.dayIndex)?.size ?? 0;
              const isSelected = day.dayIndex === selectedDayIndex;
              return (
                <button
                  key={day.isoDate}
                  type="button"
                  onClick={() => onSelectDay(day.dayIndex)}
                  aria-label={`Jump to ${day.weekdayFull} (${filled} of ${MEAL_SLOTS.length} meal slots filled)`}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'border-forest bg-forest text-cream dark:border-lime dark:bg-lime dark:text-forest-dark'
                      : 'border-forest/15 bg-cream/70 text-forest-dark hover:bg-sand dark:border-white/15 dark:bg-[#101C15]/80 dark:text-cream dark:hover:bg-white/10'
                  }`}
                >
                  {day.weekdayShort} ({filled}/3)
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-forest/15 bg-cream/60 p-4 dark:border-white/10 dark:bg-[#101C15]/75">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-forest dark:text-lime" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80">
              Shopping Availability
            </p>
          </div>
          <span className="font-mono text-xs text-forest-dark/70 dark:text-cream/70">
            {unpurchasedShoppingCount} on list
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-forest-dark/75 dark:text-cream/75">
          {weekMeals.length === 0 ? (
            'Schedule meals this week to see missing ingredients and pantry coverage.'
          ) : (
            <>
              <strong>{missingCount}</strong> missing item(s) to add from this week&apos;s meals;{' '}
              <strong>{coveredCount}</strong> ingredient(s) already stocked in your pantry.
            </>
          )}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGenerateShopping}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
          >
            Sync Missing ({missingCount})
          </button>
          <button
            type="button"
            onClick={onOpenShoppingTab}
            className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-white px-3 py-2 text-xs font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
          >
            Open List
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
};
