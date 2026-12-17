import React, { useId, useState } from 'react';
import { INGREDIENT_CATEGORIES, MEASUREMENT_UNITS } from '@/constants';
import { IngredientCategory, MeasurementUnit, PantryItem } from '@/types';
import { addDaysToDateString, toLocalDateString } from '@/utils/date';
import { validatePantryInput } from '@/utils/validation';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { Modal } from '@/components/common/Modal';
import { VoiceIngredientInput } from '@/components/pantry/VoiceIngredientInput';

interface IngredientFormModalProps {
  open: boolean;
  editingItem: PantryItem | null;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    quantity: number;
    unit: MeasurementUnit;
    category: IngredientCategory;
    purchaseDate: string;
    expiryDate: string;
    notes?: string;
    isPriority?: boolean;
  }) => Promise<void>;
}

const IngredientFormBody: React.FC<{
  editingItem: PantryItem | null;
  onClose: () => void;
  onSubmit: IngredientFormModalProps['onSubmit'];
}> = ({ editingItem, onClose, onSubmit }) => {
  const formId = useId();
  const today = toLocalDateString();
  const [name, setName] = useState(() => editingItem?.name ?? '');
  const [quantity, setQuantity] = useState(() => (editingItem ? String(editingItem.quantity) : '1'));
  const [unit, setUnit] = useState<MeasurementUnit>(() => editingItem?.unit ?? 'pcs');
  const [category, setCategory] = useState<IngredientCategory>(
    () => editingItem?.category ?? 'Produce'
  );
  const [purchaseDate, setPurchaseDate] = useState(() => editingItem?.purchaseDate ?? today);
  const [expiryDate, setExpiryDate] = useState(
    () => editingItem?.expiryDate ?? addDaysToDateString(today, 5)
  );
  const [notes, setNotes] = useState(() => editingItem?.notes ?? '');
  const [isPriority, setIsPriority] = useState(() => Boolean(editingItem?.isPriority));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const speech = useSpeechRecognition({
    onFinalTranscript: (transcript) => {
      setName((prev) => (prev.trim().length > 0 ? prev : transcript));
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericQty = Number(quantity);
    const check = validatePantryInput({
      name,
      quantity: numericQty,
      unit,
      category,
      purchaseDate,
      expiryDate,
    });

    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        quantity: numericQty,
        unit,
        category,
        purchaseDate,
        expiryDate,
        notes: notes.trim() || undefined,
        isPriority,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <VoiceIngredientInput
        inputId={`${formId}-name`}
        label="Ingredient Name"
        value={name}
        onChange={setName}
        error={errors.name}
        speechStatus={speech.status}
        isSpeechSupported={speech.isSupported}
        interimTranscript={speech.interimTranscript}
        speechError={speech.errorMessage}
        onStartVoice={speech.startListening}
        onStopVoice={speech.stopListening}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`${formId}-qty`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Quantity
          </label>
          <input
            id={`${formId}-qty`}
            type="number"
            min="0.01"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            required
          />
          {errors.quantity ? <p className="mt-1 text-xs text-spoil">{errors.quantity}</p> : null}
        </div>

        <div>
          <label
            htmlFor={`${formId}-unit`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Unit
          </label>
          <select
            id={`${formId}-unit`}
            value={unit}
            onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          >
            {MEASUREMENT_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${formId}-category`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Category
          </label>
          <select
            id={`${formId}-category`}
            value={category}
            onChange={(e) => setCategory(e.target.value as IngredientCategory)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          >
            {INGREDIENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${formId}-purchase`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Purchase Date
          </label>
          <input
            id={`${formId}-purchase`}
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            required
          />
          {errors.purchaseDate ? (
            <p className="mt-1 text-xs text-spoil">{errors.purchaseDate}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${formId}-expiry`}
            className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
          >
            Expiry Date
          </label>
          <input
            id={`${formId}-expiry`}
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            required
          />
          {errors.expiryDate ? (
            <p className="mt-1 text-xs text-spoil">{errors.expiryDate}</p>
          ) : null}
        </div>
      </div>

      <div>
        <label
          htmlFor={`${formId}-notes`}
          className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
        >
          Storage or Usage Notes (Optional)
        </label>
        <input
          id={`${formId}-notes`}
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Opened carton, top shelf"
          className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-forest-dark dark:text-cream">
        <input
          type="checkbox"
          checked={isPriority}
          onChange={(e) => setIsPriority(e.target.checked)}
          className="h-4 w-4 rounded accent-forest"
        />
        Prioritize this ingredient for upcoming meals
      </label>

      <div className="flex justify-end gap-3 pt-2">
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
          {editingItem ? 'Save Changes' : 'Add to Pantry'}
        </button>
      </div>
    </form>
  );
};

export const IngredientFormModal: React.FC<IngredientFormModalProps> = ({
  open,
  editingItem,
  onClose,
  onSubmit,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title={editingItem ? 'Edit Ingredient' : 'Add Pantry Ingredient'}
    subtitle="Expiry status is calculated automatically from your local calendar date."
  >
    {open ? (
      <IngredientFormBody
        key={editingItem?.id ?? 'new-ingredient'}
        editingItem={editingItem}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    ) : null}
  </Modal>
);
