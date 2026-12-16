import React, { useId, useState } from 'react';
import { MEAL_SLOTS, WEEKDAY_LABELS } from '@/constants';
import { DayOfWeek, MealSlot, PlannedMealEntry, RecipeMatchResult } from '@/types';
import { Modal } from '@/components/common/Modal';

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
  const [customTitle, setCustomTitle] = useState(() => editingEntry?.customTitle ?? '');
  const [servings, setServings] = useState(() =>
    String(editingEntry?.servings ?? defaultServings)
  );
  const [notes, setNotes] = useState(() => editingEntry?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericServings = Math.max(1, Math.round(Number(servings) || 1));

    if (mode === 'recipe') {
      const selected = recipeMatches.find((m) => m.recipe.id === recipeId);
      if (!selected) {
        setError('Please select a recipe.');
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
        <div>
          <label
            htmlFor={`${formId}-recipe`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Recipe (sorted by pantry match)
          </label>
          <select
            id={`${formId}-recipe`}
            value={recipeId}
            onChange={(e) => setRecipeId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          >
            {recipeMatches.map((m) => (
              <option key={m.recipe.id} value={m.recipe.id}>
                {m.recipe.title} ({m.matchPercentage}% pantry match)
              </option>
            ))}
          </select>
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
          <input
            id={`${formId}-servings`}
            type="number"
            min="1"
            max="20"
            value={servings}
            onChange={(e) => setServings(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          />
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

      {error ? <p className="text-xs text-spoil">{error}</p> : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {editingEntry && onDelete ? (
          <button
            type="button"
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
            className="rounded-xl bg-forest px-5 py-2 text-sm font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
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