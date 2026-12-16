import React, { useMemo, useState } from 'react';
import { CalendarPlus, CheckCircle2, CircleAlert, Clock, ShoppingBag } from 'lucide-react';
import { MEAL_SLOTS, WEEKDAY_LABELS } from '@/constants';
import { DayOfWeek, MealSlot, PantryItemWithExpiry, RecipeMatchResult } from '@/types';
import { findSubstitutionsForIngredient } from '@/services/recipes/recipeMatcher';
import { formatQuantity } from '@/utils/units';
import { getWeekStartDate } from '@/utils/date';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';

interface RecipeDetailModalProps {
  match: RecipeMatchResult | null;
  pantryItems: PantryItemWithExpiry[];
  onClose: () => void;
  onAddMissingToShopping: (match: RecipeMatchResult) => Promise<number>;
  onScheduleRecipe: (input: {
    weekStartDate: string;
    dayIndex: DayOfWeek;
    slot: MealSlot;
    recipeId: string;
    customTitle: string;
    servings: number;
  }) => Promise<void>;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  match,
  pantryItems,
  onClose,
  onAddMissingToShopping,
  onScheduleRecipe,
}) => {
  const [shoppingNotice, setShoppingNotice] = useState<string | null>(null);
  const [dayIndex, setDayIndex] = useState<DayOfWeek>(0);
  const [slot, setSlot] = useState<MealSlot>('Dinner');
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  const missingOrPartialSubs = useMemo(() => {
    if (!match) return [];
    const needingHelp = match.ingredientStatuses
      .filter((s) => !s.ingredient.optional && (s.availability === 'missing' || s.availability === 'partial'))
      .map((s) => s.ingredient);
    return needingHelp.map((ing) => ({
      ingredient: ing,
      entries: findSubstitutionsForIngredient(ing.normalizedKey, pantryItems),
    }));
  }, [match, pantryItems]);

  if (!match) return null;

  const { recipe, ingredientStatuses, matchPercentage } = match;
  const itemsToBuyCount = ingredientStatuses.filter(
    (s) => !s.ingredient.optional && (s.availability === 'missing' || s.availability === 'partial')
  ).length;

  const handleAddShopping = async () => {
    const addedCount = await onAddMissingToShopping(match);
    setShoppingNotice(
      addedCount > 0
        ? `Added ${addedCount} missing/short ingredient(s) to your shopping list.`
        : 'All needed ingredients are already covered on your shopping list.'
    );
  };

  const handleSchedule = async () => {
    await onScheduleRecipe({
      weekStartDate: getWeekStartDate(),
      dayIndex,
      slot,
      recipeId: recipe.id,
      customTitle: recipe.title,
      servings: recipe.servings,
    });
    setPlanNotice(`Scheduled for ${WEEKDAY_LABELS[dayIndex]} ${slot}.`);
  };

  return (
    <Modal
      open={Boolean(match)}
      onClose={() => {
        setShoppingNotice(null);
        setPlanNotice(null);
        onClose();
      }}
      title={recipe.title}
      subtitle={`${recipe.prepMinutes + recipe.cookMinutes} min total • ${recipe.servings} servings • ${recipe.difficulty}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={matchPercentage === 100 ? 'fresh' : 'accent'}>
            {matchPercentage}% Pantry Match
          </Badge>
          {recipe.mealTypes.map((m) => (
            <Badge key={m} variant="neutral">
              {m}
            </Badge>
          ))}
          {recipe.dietaryTags.map((tag) => (
            <Badge key={tag} variant="neutral">
              {tag}
            </Badge>
          ))}
        </div>

        <p className="text-sm leading-relaxed text-forest-dark/80 dark:text-cream/80">
          {recipe.description}
        </p>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg text-forest-dark dark:text-cream">Ingredients</h3>
            {itemsToBuyCount > 0 ? (
              <button
                type="button"
                onClick={() => void handleAddShopping()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-1.5 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                Add {itemsToBuyCount} Needed to Shopping List
              </button>
            ) : null}
          </div>

          {shoppingNotice ? (
            <p role="status" className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {shoppingNotice}
            </p>
          ) : null}

          <ul className="mt-3 divide-y divide-forest/10 rounded-xl border border-forest/10 dark:divide-white/10 dark:border-white/10">
            {ingredientStatuses.map((status) => {
              const ing = status.ingredient;
              const isSufficient = status.availability === 'sufficient';
              const isPartial = status.availability === 'partial';
              const isUnverified = status.availability === 'unverified-unit';

              return (
                <li
                  key={`${ing.normalizedKey}-${ing.name}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    {isSufficient || isUnverified ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : isPartial ? (
                      <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    ) : (
                      <CircleAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    )}
                    <div>
                      <span className="font-medium text-forest-dark dark:text-cream">
                        {ing.name}
                        {ing.optional ? (
                          <span className="ml-1.5 text-xs font-normal text-forest-dark/55 dark:text-cream/55">
                            (optional)
                          </span>
                        ) : null}
                      </span>
                      {isUnverified && status.unverifiedPantryNote ? (
                        <p className="text-[11px] text-forest-dark/65 dark:text-cream/65">
                          Pantry has {status.unverifiedPantryNote} (different unit)
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono text-forest-dark/75 dark:text-cream/75">
                      {formatQuantity(ing.quantity, ing.unit)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        isSufficient
                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : isUnverified
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : isPartial
                              ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                              : 'bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-200'
                      }`}
                    >
                      {isSufficient
                        ? 'In Pantry'
                        : isUnverified
                          ? 'In Pantry (check unit)'
                          : isPartial
                            ? `Partial (${status.availableInRecipeUnit ?? 0}/${ing.quantity} ${ing.unit})`
                            : 'Missing'}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {missingOrPartialSubs.some((item) => item.entries.length > 0) ? (
          <section className="rounded-2xl border border-forest/10 bg-cream/70 p-4 dark:border-white/10 dark:bg-[#101C15]/80">
            <h3 className="font-serif text-lg text-forest-dark dark:text-cream">
              Suggested Ingredient Substitutions
            </h3>
            <div className="mt-3 space-y-3">
              {missingOrPartialSubs.map(({ ingredient, entries }) =>
                entries.map((entry) => (
                  <div key={`${ingredient.name}-${entry.id}`} className="text-xs">
                    <p className="font-semibold text-forest dark:text-lime">
                      Instead of {ingredient.name}:
                    </p>
                    <ul className="mt-1 space-y-1">
                      {entry.enrichedSubstitutes.map((sub) => (
                        <li key={sub.name} className="text-forest-dark/80 dark:text-cream/80">
                          <strong>{sub.name}</strong> ({sub.ratio}) — {sub.notes}
                          {sub.inPantry ? (
                            <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                              In your pantry
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          </section>
        ) : null}

        <section>
          <h3 className="font-serif text-lg text-forest-dark dark:text-cream">Preparation</h3>
          <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-forest-dark/85 dark:text-cream/85">
            {recipe.steps.map((step, index) => (
              <li key={index} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sprout font-mono text-xs font-bold text-forest-dark dark:bg-forest dark:text-lime">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {recipe.tips ? (
            <p className="mt-3 rounded-xl bg-sand/70 px-3.5 py-2.5 text-xs text-forest-dark/80 dark:bg-white/5 dark:text-cream/80">
              <strong>Zero-waste tip:</strong> {recipe.tips}
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-forest/15 bg-sand/40 p-4 dark:border-white/10 dark:bg-white/5">
          <h3 className="font-serif text-base text-forest-dark dark:text-cream">
            Schedule This Week
          </h3>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <select
              aria-label="Select day of week"
              value={dayIndex}
              onChange={(e) => setDayIndex(Number(e.target.value) as DayOfWeek)}
              className="rounded-xl border border-forest/20 bg-white px-3 py-2 text-xs font-medium text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              {WEEKDAY_LABELS.map((label, idx) => (
                <option key={label} value={idx}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Select meal slot"
              value={slot}
              onChange={(e) => setSlot(e.target.value as MealSlot)}
              className="rounded-xl border border-forest/20 bg-white px-3 py-2 text-xs font-medium text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              {MEAL_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleSchedule()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add to Meal Plan
            </button>
          </div>
          {planNotice ? (
            <p role="status" className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {planNotice}
            </p>
          ) : null}
        </section>
      </div>
    </Modal>
  );
};