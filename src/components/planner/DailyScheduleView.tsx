import React from 'react';
import {
  BookOpen,
  Clock,
  Coffee,
  Minus,
  MoonStar,
  Pencil,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import { MEAL_SLOTS } from '@/constants';
import { MealSlot, PlannedMealEntry, RecipeMatchResult } from '@/types';
import { DayCalendarMeta } from '@/utils/date';
import { Badge } from '@/components/common/Badge';

interface DailyScheduleViewProps {
  selectedDay: DayCalendarMeta;
  dayMeals: PlannedMealEntry[];
  recipeMatchesById: Map<string, RecipeMatchResult>;
  onAddMeal: (slot: MealSlot) => void;
  onEditMeal: (entry: PlannedMealEntry) => void;
  onRemoveMeal: (id: string) => void;
  onUpdateServings: (entry: PlannedMealEntry, nextServings: number) => void;
  onViewRecipe: (match: RecipeMatchResult) => void;
}

const SLOT_META: Record<
  MealSlot,
  { icon: React.ComponentType<{ className?: string }>; subtitle: string }
> = {
  Breakfast: {
    icon: Coffee,
    subtitle: 'Start the morning with ingredients on hand',
  },
  Lunch: {
    icon: Sun,
    subtitle: 'Midday meals and leftovers repurposing',
  },
  Dinner: {
    icon: MoonStar,
    subtitle: 'Evening cooking and household favorites',
  },
};

export const DailyScheduleView: React.FC<DailyScheduleViewProps> = ({
  selectedDay,
  dayMeals,
  recipeMatchesById,
  onAddMeal,
  onEditMeal,
  onRemoveMeal,
  onUpdateServings,
  onViewRecipe,
}) => {
  return (
    <section
      id="planner-daily-schedule"
      role="tabpanel"
      aria-labelledby={`planner-day-tab-${selectedDay.dayIndex}`}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/15 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#17291F]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-2xl text-forest-dark dark:text-cream">
              {selectedDay.fullDateLabel}
            </h3>
            {selectedDay.isToday ? <Badge variant="accent">Today</Badge> : null}
          </div>
          <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
            {dayMeals.length === 0
              ? 'No meals scheduled for this day yet. Add breakfast, lunch, or dinner below.'
              : `${dayMeals.length} ${dayMeals.length === 1 ? 'meal' : 'meals'} scheduled for ${selectedDay.weekdayFull}`}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {MEAL_SLOTS.map((slot) => {
          const planned = dayMeals.filter((m) => m.slot === slot);
          const meta = SLOT_META[slot];
          const Icon = meta.icon;

          return (
            <section
              key={slot}
              aria-label={`${slot} schedule`}
              className="rounded-2xl border border-forest/15 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#17291F]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/10 pb-4 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sprout text-forest-dark dark:bg-forest/60 dark:text-lime">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-forest dark:text-lime">
                      {slot}
                    </h4>
                    <p className="text-xs text-forest-dark/60 dark:text-cream/60">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onAddMeal(slot)}
                  aria-label={`Add ${slot} for ${selectedDay.weekdayShort}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark dark:hover:bg-lime/90"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add {slot}
                </button>
              </div>

              {planned.length === 0 ? (
                <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-forest/20 bg-cream/55 px-4 py-4 sm:flex-row sm:items-center dark:border-white/15 dark:bg-[#101C15]/60">
                  <p className="text-sm text-forest-dark/60 dark:text-cream/60">
                    No {slot.toLowerCase()} scheduled yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddMeal(slot)}
                    className="text-xs font-semibold text-forest underline decoration-forest/40 underline-offset-4 transition hover:text-forest-mid dark:text-lime"
                  >
                    Schedule a {slot.toLowerCase()} meal
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {planned.map((entry) => {
                    const recipeMatch = entry.recipeId
                      ? recipeMatchesById.get(entry.recipeId)
                      : undefined;
                    const totalMinutes = recipeMatch
                      ? recipeMatch.recipe.prepMinutes + recipeMatch.recipe.cookMinutes
                      : null;

                    return (
                      <article
                        key={entry.id}
                        className="rounded-xl border border-forest/15 bg-cream/60 p-4 sm:p-5 transition hover:border-forest/30 dark:border-white/10 dark:bg-[#101C15]/75 dark:hover:border-lime/40"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <h5 className="font-serif text-xl text-forest-dark dark:text-cream">
                                {entry.customTitle}
                              </h5>
                              {recipeMatch ? (
                                <Badge
                                  variant={
                                    recipeMatch.matchPercentage >= 75
                                      ? 'fresh'
                                      : recipeMatch.matchPercentage > 0
                                        ? 'accent'
                                        : 'neutral'
                                  }
                                >
                                  {recipeMatch.matchPercentage}% pantry match
                                </Badge>
                              ) : (
                                <Badge variant="neutral">Custom meal</Badge>
                              )}
                              {totalMinutes !== null ? (
                                <span className="inline-flex items-center gap-1 text-xs text-forest-dark/65 dark:text-cream/65">
                                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  {totalMinutes} min
                                </span>
                              ) : null}
                            </div>

                            {recipeMatch ? (
                              <p className="text-sm leading-relaxed text-forest-dark/75 dark:text-cream/75">
                                {recipeMatch.recipe.description}
                              </p>
                            ) : null}

                            {entry.notes ? (
                              <p className="rounded-lg bg-white/85 px-3 py-2 text-xs text-forest-dark/80 dark:bg-white/5 dark:text-cream/80">
                                Note: {entry.notes}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                            <div
                              className="inline-flex items-center gap-1.5 rounded-xl border border-forest/15 bg-white px-2 py-1 dark:border-white/15 dark:bg-[#17291F]"
                              aria-label={`Servings for ${entry.customTitle}`}
                            >
                              <button
                                type="button"
                                disabled={entry.servings <= 1}
                                aria-label={`Decrease servings for ${entry.customTitle}`}
                                onClick={() => onUpdateServings(entry, Math.max(1, entry.servings - 1))}
                                className="rounded-md p-1 text-forest-dark transition hover:bg-sand disabled:opacity-40 dark:text-cream dark:hover:bg-white/10"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-[4.75rem] text-center font-mono text-xs font-semibold text-forest-dark dark:text-cream">
                                {entry.servings} {entry.servings === 1 ? 'serving' : 'servings'}
                              </span>
                              <button
                                type="button"
                                disabled={entry.servings >= 20}
                                aria-label={`Increase servings for ${entry.customTitle}`}
                                onClick={() => onUpdateServings(entry, Math.min(20, entry.servings + 1))}
                                className="rounded-md p-1 text-forest-dark transition hover:bg-sand disabled:opacity-40 dark:text-cream dark:hover:bg-white/10"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {recipeMatch ? (
                                <button
                                  type="button"
                                  onClick={() => onViewRecipe(recipeMatch)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-forest/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-forest transition hover:bg-sprout/60 dark:border-white/15 dark:bg-[#17291F] dark:text-lime dark:hover:bg-forest/50"
                                >
                                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                  View Recipe
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => onEditMeal(entry)}
                                aria-label={`Edit ${entry.customTitle}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-forest/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveMeal(entry.id)}
                                aria-label={`Remove ${entry.customTitle} from ${slot}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-spoil transition hover:bg-red-50 dark:border-red-900/50 dark:bg-[#17291F] dark:hover:bg-red-950/50"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
};
