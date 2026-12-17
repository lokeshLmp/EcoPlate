import React, { useId, useMemo, useState } from 'react';
import { Check, Clock, Minus, Plus, Search, Sparkles } from 'lucide-react';
import { MEAL_SLOTS, WEEKDAY_LABELS } from '@/constants';
import { DayOfWeek, MealSlot, PlannedMealEntry, RecipeMatchResult } from '@/types';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';

interface MealSlotModalProps {
  open: boolean;
  weekStartDate: string;
  dayIndex: DayOfWeek;
  slot: MealSlot;
  editingEntry: PlannedMealEntry | null;
  recipeMatches: RecipeMatchResult[];
  defaultServings: number;
  onClose: () => void;
  onSave: (entry: Omit<PlannedMealEntry, 'id'> & { id?: string }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

const MealSlotFormBody: React.FC<{
  weekStartDate: string;
  initialDay: DayOfWeek;
  initialSlot: MealSlot;
  editingEntry: PlannedMealEntry | null;
  recipeMatches: RecipeMatchResult[];
  defaultServings: number;
  onClose: () => void;
  onSave: MealSlotModalProps['onSave'];
  onDelete?: (id: string) => Promise<void>;
}> = ({
  weekStartDate,
  initialDay,
  initialSlot,
  editingEntry,
  recipeMatches,
  defaultServings,
  onClose,
  onSave,
  onDelete,
}) => {
  const formId = useId();
  const [dayIndex, setDayIndex] = useState<DayOfWeek>(() => editingEntry?.dayIndex ?? initialDay);
  const [slot, setSlot] = useState<MealSlot>(() => editingEntry?.slot ?? initialSlot);
  const [mode, setMode] = useState<'recipe' | 'custom'>(() =>
    editingEntry && !editingEntry.recipeId ? 'custom' : 'recipe'
  );
  const [recipeId, setRecipeId] = useState<string>(
    () => editingEntry?.recipeId ?? recipeMatches[0]?.recipe.id ?? ''
  );
  const [recipeSearch, setRecipeSearch] = useState('');
  const [filterBySlot, setFilterBySlot] = useState(false);
  const [customTitle, setCustomTitle] = useState(() => editingEntry?.customTitle ?? '');
  const [servings, setServings] = useState(() =>
    String(editingEntry?.servings ?? defaultServings)
  );
  const [notes, setNotes] = useState(() => editingEntry?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const visibleRecipes = useMemo(() => {
    const query = recipeSearch.trim().toLowerCase();
    const list = recipeMatches.filter((m) => {
      if (filterBySlot && !m.recipe.mealTypes.includes(slot)) return false;
      if (!query) return true;
      return (
        m.recipe.title.toLowerCase().includes(query) ||
        m.recipe.description.toLowerCase().includes(query) ||
        m.recipe.ingredients.some((i) => i.name.toLowerCase().includes(query))
      );
    });

    return [...list].sort((a, b) => {
      const aFit = a.recipe.mealTypes.includes(slot) ? 1 : 0;
      const bFit = b.recipe.mealTypes.includes(slot) ? 1 : 0;
      if (b.matchPercentage !== a.matchPercentage) return b.matchPercentage - a.matchPercentage;
      if (b.expiringMatchedCount !== a.expiringMatchedCount) {
        return b.expiringMatchedCount - a.expiringMatchedCount;
      }
      return bFit - aFit;
    });
  }, [recipeMatches, recipeSearch, filterBySlot, slot]);

  const adjustServings = (delta: number) => {
    const current = Math.round(Number(servings) || defaultServings);
    const next = Math.min(20, Math.max(1, current + delta));
    setServings(String(next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedServings = Number(servings);
    if (!Number.isFinite(parsedServings) || parsedServings < 1 || parsedServings > 20) {
      setError('Servings must be between 1 and 20.');
      return;
    }
    const numericServings = Math.round(parsedServings);
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'recipe') {
        const selected = recipeMatches.find((m) => m.recipe.id === recipeId);
        if (!selected) {
          setError('Please select a recipe from the list.');
          return;
        }
        await onSave({
          id: editingEntry?.id,
          weekStartDate,
          dayIndex,
          slot,
          recipeId: selected.recipe.id,
          customTitle: selected.recipe.title,
          servings: numericServings,
          notes: notes.trim() || undefined,
        });
      } else {
        const trimmed = customTitle.trim();
        if (!trimmed) {
          setError('Enter a meal title.');
          return;
        }
        await onSave({
          id: editingEntry?.id,
          weekStartDate,
          dayIndex,
          slot,
          customTitle: trimmed,
          servings: numericServings,
          notes: notes.trim() || undefined,
        });
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${formId}-day`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Day
          </label>
          <select
            id={`${formId}-day`}
            value={dayIndex}
            onChange={(e) => setDayIndex(Number(e.target.value) as DayOfWeek)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          >
            {WEEKDAY_LABELS.map((label, idx) => (
              <option key={label} value={idx}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${formId}-slot`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Meal Slot
          </label>
          <select
            id={`${formId}-slot`}
            value={slot}
            onChange={(e) => setSlot(e.target.value as MealSlot)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          >
            {MEAL_SLOTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-forest/15 bg-cream/70 p-1 dark:border-white/10 dark:bg-[#101C15]">
          <button
            type="button"
            onClick={() => setMode('recipe')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'recipe'
                ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                : 'text-forest-dark/75 dark:text-cream/75'
            }`}
          >
            Choose Curated Recipe
          </button>
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'custom'
                ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                : 'text-forest-dark/75 dark:text-cream/75'
            }`}
          >
            Custom Meal
          </button>
        </div>

        {mode === 'recipe' ? (
          <button
            type="button"
            onClick={() => setFilterBySlot((prev) => !prev)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              filterBySlot
                ? 'border-forest bg-sprout/70 text-forest-dark dark:border-lime dark:bg-forest/50 dark:text-lime'
                : 'border-forest/15 text-forest-dark/70 hover:bg-sand dark:border-white/15 dark:text-cream/70'
            }`}
          >
            {filterBySlot ? `Showing ${slot} fits` : `Filter by ${slot}`}
          </button>
        ) : null}
      </div>

      {mode === 'recipe' ? (
        <div className="space-y-2.5">
          <div className="relative">
            <label htmlFor={`${formId}-recipe-search`} className="sr-only">
              Search recipes
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-forest-dark/45 dark:text-cream/45"
              aria-hidden="true"
            />
            <input
              id={`${formId}-recipe-search`}
              type="search"
              value={recipeSearch}
              onChange={(e) => setRecipeSearch(e.target.value)}
              placeholder="Search recipes by title or pantry ingredient..."
              className="w-full rounded-xl border border-forest/20 bg-cream/60 py-2 pr-3.5 pl-9 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            />
          </div>

          <div
            role="radiogroup"
            aria-label="Curated recipes sorted by pantry availability"
            className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-forest/15 bg-cream/45 p-2 dark:border-white/10 dark:bg-[#101C15]/60"
          >
            {visibleRecipes.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-forest-dark/65 dark:text-cream/65">
                No curated recipes match that filter. Clear the filter or switch to Custom Meal.
              </p>
            ) : (
              visibleRecipes.map((m) => {
                const selected = m.recipe.id === recipeId;
                const totalMin = m.recipe.prepMinutes + m.recipe.cookMinutes;
                return (
                  <button
                    key={m.recipe.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setRecipeId(m.recipe.id)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      selected
                        ? 'border-forest bg-sprout/55 shadow-xs dark:border-lime dark:bg-forest/50'
                        : 'border-forest/10 bg-white hover:border-forest/30 dark:border-white/10 dark:bg-[#17291F] dark:hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-forest-dark dark:text-cream">
                          {m.recipe.title}
                        </span>
                        <Badge
                          variant={
                            m.matchPercentage >= 75
                              ? 'fresh'
                              : m.matchPercentage > 0
                                ? 'accent'
                                : 'neutral'
                          }
                        >
                          {m.matchPercentage}% match
                        </Badge>
                        {m.expiringMatchedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                            Uses {m.expiringMatchedCount} expiring
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 flex items-center gap-3 text-[11px] text-forest-dark/65 dark:text-cream/65">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {totalMin} min
                        </span>
                        <span>{m.recipe.difficulty}</span>
                        <span>{m.recipe.mealTypes.join(' / ')}</span>
                      </p>
                    </div>
                    <span
                      className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-forest bg-forest text-cream dark:border-lime dark:bg-lime dark:text-forest-dark'
                          : 'border-forest/25 dark:border-white/25'
                      }`}
                      aria-hidden="true"
                    >
                      {selected ? <Check className="h-3 w-3" /> : null}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div>
          <label
            htmlFor={`${formId}-custom`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Custom Meal Name
          </label>
          <input
            id={`${formId}-custom`}
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="e.g. Leftover Veggie Soup + Sourdough"
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${formId}-servings`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Servings
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease planned servings"
              onClick={() => adjustServings(-1)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-forest/20 bg-cream/60 text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#101C15] dark:text-cream dark:hover:bg-white/10"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <input
              id={`${formId}-servings`}
              type="number"
              min="1"
              max="20"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2 text-center font-mono text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            />
            <button
              type="button"
              aria-label="Increase planned servings"
              onClick={() => adjustServings(1)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-forest/20 bg-cream/60 text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#101C15] dark:text-cream dark:hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-notes`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Notes (Optional)
          </label>
          <input
            id={`${formId}-notes`}
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Use expiring spinach first"
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-xs text-spoil">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {editingEntry && onDelete ? (
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              void onDelete(editingEntry.id);
              onClose();
            }}
            className="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-spoil transition hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/50"
          >
            Remove Meal
          </button>
        ) : (
          <span />
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-forest/20 px-4 py-2 text-sm font-medium text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-forest px-5 py-2 text-sm font-semibold text-cream transition hover:bg-forest-mid disabled:opacity-60 dark:bg-lime dark:text-forest-dark"
          >
            {editingEntry ? 'Save Meal' : 'Add Meal'}
          </button>
        </div>
      </div>
    </form>
  );
};

export const MealSlotModal: React.FC<MealSlotModalProps> = (props) => (
  <Modal
    open={props.open}
    onClose={props.onClose}
    title={props.editingEntry ? 'Edit Planned Meal' : 'Plan a Meal'}
    subtitle={`Week starting ${props.weekStartDate}`}
  >
    {props.open ? (
      <MealSlotFormBody
        key={props.editingEntry?.id ?? `${props.dayIndex}-${props.slot}`}
        weekStartDate={props.weekStartDate}
        initialDay={props.dayIndex}
        initialSlot={props.slot}
        editingEntry={props.editingEntry}
        recipeMatches={props.recipeMatches}
        defaultServings={props.defaultServings}
        onClose={props.onClose}
        onSave={props.onSave}
        onDelete={props.onDelete}
      />
    ) : null}
  </Modal>
);
