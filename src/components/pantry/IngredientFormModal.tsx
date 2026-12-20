import React, { useId, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { INGREDIENT_CATEGORIES, MEASUREMENT_UNITS } from '@/constants';
import { IngredientCategory, MeasurementUnit, PantryItem } from '@/types';
import { addDaysToDateString, toLocalDateString } from '@/utils/date';
import { validatePantryInput } from '@/utils/validation';
import { ParsedVoiceIngredient, parseVoiceIngredientTranscript } from '@/utils/voiceIngredientParser';
import { DEFAULT_SPEECH_LANG, useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { Modal } from '@/components/common/Modal';
import { VoiceIngredientInput } from '@/components/pantry/VoiceIngredientInput';

interface IngredientFormModalProps {
  open: boolean;
  editingItem: PantryItem | null;
  speechLang?: string;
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
  speechLang: string;
  onClose: () => void;
  onSubmit: IngredientFormModalProps['onSubmit'];
}> = ({ editingItem, speechLang, onClose, onSubmit }) => {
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

  // Track whether fields were manually edited so voice never silently overwrites user data
  const [nameTouched, setNameTouched] = useState(() => Boolean(editingItem));
  const [quantityTouched, setQuantityTouched] = useState(() => Boolean(editingItem));
  const [unitTouched, setUnitTouched] = useState(() => Boolean(editingItem));
  const [voiceFeedback, setVoiceFeedback] = useState<{
    parsed: ParsedVoiceIngredient;
    appliedAutomatically: boolean;
  } | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const applyParsedVoice = (parsed: ParsedVoiceIngredient, forceReplace = false) => {
    const canAutoSetName = forceReplace || (!nameTouched && name.trim().length === 0);
    const canAutoSetQty = forceReplace || (canAutoSetName && !quantityTouched);
    const canAutoSetUnit = forceReplace || (canAutoSetName && !unitTouched);

    if (canAutoSetName && parsed.ingredientName) {
      setName(parsed.ingredientName);
    }
    if (canAutoSetQty && parsed.detectedQuantity !== undefined) {
      setQuantity(String(parsed.detectedQuantity));
    }
    if (canAutoSetUnit && parsed.detectedUnit !== undefined) {
      setUnit(parsed.detectedUnit);
    }

    setVoiceFeedback({
      parsed,
      appliedAutomatically: canAutoSetName,
    });
  };

  const speech = useSpeechRecognition({
    lang: speechLang,
    onFinalTranscript: (transcript) => {
      if (!transcript.trim()) return;
      const parsed = parseVoiceIngredientTranscript(transcript);
      if (!parsed.ingredientName && !parsed.rawTranscript) return;
      applyParsedVoice(parsed, false);
    },
  });

  const handleRevertVoice = () => {
    if (!voiceFeedback) return;
    setName('');
    setQuantity(editingItem ? String(editingItem.quantity) : '1');
    setUnit(editingItem?.unit ?? 'pcs');
    setNameTouched(Boolean(editingItem));
    setQuantityTouched(Boolean(editingItem));
    setUnitTouched(Boolean(editingItem));
    setVoiceFeedback(null);
    speech.reset();
  };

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

    setErrors({});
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
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* 1. Ingredient Name with Voice Input */}
      <section className="space-y-2.5">
        <VoiceIngredientInput
          inputId={`${formId}-name`}
          label="Ingredient Name"
          value={name}
          onChange={(next) => {
            setName(next);
            setNameTouched(next.trim().length > 0);
            if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
          }}
          error={errors.name || undefined}
          speechStatus={speech.status}
          isSpeechSupported={speech.isSupported}
          interimTranscript={speech.interimTranscript}
          speechError={speech.errorMessage}
          speechLang={speech.lang}
          onStartVoice={speech.startListening}
          onStopVoice={speech.stopListening}
        />

        {voiceFeedback ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-forest/15 bg-sprout/45 px-3.5 py-2.5 text-xs text-forest-dark dark:border-lime/25 dark:bg-forest/40 dark:text-cream"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest dark:text-lime" aria-hidden="true" />
              <div>
                <p className="font-medium">
                  Heard: &ldquo;{voiceFeedback.parsed.rawTranscript}&rdquo;
                </p>
                <p className="mt-0.5 text-[11px] text-forest-dark/75 dark:text-cream/75">
                  {voiceFeedback.appliedAutomatically
                    ? voiceFeedback.parsed.detectedQuantity !== undefined &&
                      voiceFeedback.parsed.detectedUnit
                      ? `Populated "${voiceFeedback.parsed.ingredientName}" (${voiceFeedback.parsed.detectedQuantity} ${voiceFeedback.parsed.detectedUnit}). Review before adding.`
                      : `Populated "${voiceFeedback.parsed.ingredientName}". Review or edit details below.`
                    : 'Existing input values were preserved. Apply transcript values only if you want to replace them.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!voiceFeedback.appliedAutomatically ? (
                <button
                  type="button"
                  onClick={() => applyParsedVoice(voiceFeedback.parsed, true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-forest px-2.5 py-1 text-[11px] font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Apply Transcript
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setName(voiceFeedback.parsed.rawTranscript)}
                  className="rounded-lg border border-forest/20 bg-white px-2 py-1 text-[11px] font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
                >
                  Use Raw Text
                </button>
              )}
              <button
                type="button"
                onClick={handleRevertVoice}
                aria-label="Clear voice transcript"
                className="inline-flex items-center gap-1 rounded-lg border border-forest/20 bg-white px-2 py-1 text-[11px] font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* 2. Quantity, Unit & Category */}
      <section className="grid gap-4 rounded-xl border border-forest/10 bg-cream/40 p-4 sm:grid-cols-3 dark:border-white/10 dark:bg-[#101C15]/50">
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
            aria-invalid={Boolean(errors.quantity)}
            onChange={(e) => {
              setQuantity(e.target.value);
              setQuantityTouched(true);
              if (errors.quantity) setErrors((prev) => ({ ...prev, quantity: '' }));
            }}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
            required
          />
          {errors.quantity ? (
            <p role="alert" className="mt-1 text-xs text-spoil">
              {errors.quantity}
            </p>
          ) : null}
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
            onChange={(e) => {
              setUnit(e.target.value as MeasurementUnit);
              setUnitTouched(true);
            }}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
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
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
          >
            {INGREDIENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 3. Purchase & Expiry Dates */}
      <section className="grid gap-4 sm:grid-cols-2">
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
            aria-invalid={Boolean(errors.purchaseDate)}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            required
          />
          {errors.purchaseDate ? (
            <p role="alert" className="mt-1 text-xs text-spoil">
              {errors.purchaseDate}
            </p>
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
            aria-invalid={Boolean(errors.expiryDate)}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            required
          />
          {errors.expiryDate ? (
            <p role="alert" className="mt-1 text-xs text-spoil">
              {errors.expiryDate}
            </p>
          ) : null}
        </div>
      </section>

      {/* 4. Storage or Usage Notes */}
      <section>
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
          placeholder="e.g. Opened carton, crisper drawer, use for stir-fry"
          className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
        />
      </section>

      {/* 5. Meal-Priority Toggle */}
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-forest/15 bg-cream/55 px-4 py-3 text-sm text-forest-dark transition hover:bg-sand/50 dark:border-white/10 dark:bg-[#101C15]/60 dark:text-cream dark:hover:bg-white/5">
        <input
          type="checkbox"
          checked={isPriority}
          onChange={(e) => setIsPriority(e.target.checked)}
          className="h-4 w-4 rounded accent-forest"
        />
        <span>Prioritize this ingredient for upcoming meals</span>
      </label>

      {/* 6. Cancel & Add to Pantry Actions */}
      <div className="flex flex-wrap justify-end gap-3 border-t border-forest/10 pt-4 dark:border-white/10">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-forest/20 px-4 py-2.5 text-sm font-medium text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-mid disabled:opacity-60 dark:bg-lime dark:text-forest-dark"
        >
          {submitting
            ? editingItem
              ? 'Saving...'
              : 'Adding...'
            : editingItem
              ? 'Save Changes'
              : 'Add to Pantry'}
        </button>
      </div>
    </form>
  );
};

export const IngredientFormModal: React.FC<IngredientFormModalProps> = ({
  open,
  editingItem,
  speechLang = DEFAULT_SPEECH_LANG,
  onClose,
  onSubmit,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title={editingItem ? 'Edit Ingredient' : 'Add Pantry Ingredient'}
    subtitle="Expiry status is calculated automatically from your local calendar date."
    maxWidthClass="max-w-2xl"
  >
    {open ? (
      <IngredientFormBody
        key={editingItem?.id ?? 'new-ingredient'}
        editingItem={editingItem}
        speechLang={speechLang}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    ) : null}
  </Modal>
);
