import React, { useId, useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { INGREDIENT_CATEGORIES, MEASUREMENT_UNITS } from '@/constants';
import { IngredientCategory, MeasurementUnit, WasteOutcome } from '@/types';
import { toLocalDateString } from '@/utils/date';
import { toApproximateKg } from '@/utils/units';
import { estimateCo2eKg } from '@/data/sustainabilityFactors';

interface WasteCalculatorFormProps {
  onSubmit: (input: {
    itemName: string;
    category: IngredientCategory;
    quantity: number;
    unit: MeasurementUnit;
    outcome: WasteOutcome;
    rescuedFromExpiry?: boolean;
    date: string;
    notes?: string;
  }) => Promise<void>;
}

export const WasteCalculatorForm: React.FC<WasteCalculatorFormProps> = ({ onSubmit }) => {
  const formId = useId();
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<IngredientCategory>('Produce');
  const [quantity, setQuantity] = useState('250');
  const [unit, setUnit] = useState<MeasurementUnit>('g');
  const [outcome, setOutcome] = useState<WasteOutcome>('saved');
  const [rescuedFromExpiry, setRescuedFromExpiry] = useState(true);
  const [date, setDate] = useState(() => toLocalDateString());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    const num = Number(quantity);
    const kg = Number.isFinite(num) && num > 0 ? toApproximateKg(num, unit) : 0;
    const co2e = estimateCo2eKg(kg, category);
    return { kg, co2e };
  }, [quantity, unit, category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = itemName.trim();
    const num = Number(quantity);
    if (!trimmed) {
      setError('Enter the food item name.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    setError(null);
    await onSubmit({
      itemName: trimmed,
      category,
      quantity: num,
      unit,
      outcome,
      rescuedFromExpiry: outcome === 'saved' ? rescuedFromExpiry : false,
      date,
      notes: notes.trim() || undefined,
    });
    setItemName('');
    setNotes('');
  };

  return (
    <section className="rounded-2xl border border-forest/15 bg-white p-6 dark:border-white/10 dark:bg-[#17291F]">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sprout text-forest dark:bg-forest/60 dark:text-lime">
          <Calculator className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-serif text-xl text-forest-dark dark:text-cream">
            Food Waste Calculator &amp; Logger
          </h2>
          <p className="text-xs text-forest-dark/70 dark:text-cream/70">
            Record rescued or discarded food and preview normalized mass and estimated CO2e.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${formId}-item`}
              className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
            >
              Food Item
            </label>
            <input
              id={`${formId}-item`}
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Baby Spinach, Milk, Leftover Rice"
              className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-outcome`}
              className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
            >
              Outcome
            </label>
            <select
              id={`${formId}-outcome`}
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as WasteOutcome)}
              className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              <option value="saved">Saved / Consumed Before Spoilage</option>
              <option value="discarded">Discarded / Spoiled</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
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
              className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            />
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
              className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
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
              htmlFor={`${formId}-cat`}
              className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
            >
              Category
            </label>
            <select
              id={`${formId}-cat`}
              value={category}
              onChange={(e) => setCategory(e.target.value as IngredientCategory)}
              className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              {INGREDIENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${formId}-date`}
              className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
            >
              Date
            </label>
            <input
              id={`${formId}-date`}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            />
          </div>
        </div>

        {outcome === 'saved' ? (
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-forest-dark dark:text-cream">
            <input
              type="checkbox"
              checked={rescuedFromExpiry}
              onChange={(e) => setRescuedFromExpiry(e.target.checked)}
              className="h-4 w-4 rounded accent-forest"
            />
            Rescued near expiry (Use Soon / Expiring Today)
          </label>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream/80 px-4 py-3 text-xs dark:bg-[#101C15]">
          <div className="flex flex-wrap gap-4">
            <span>
              Normalized mass: <strong className="font-mono">{preview.kg} kg</strong>
            </span>
            <span>
              Estimated lifecycle CO2e:{' '}
              <strong className="font-mono">{preview.co2e} kg CO2e</strong>
            </span>
          </div>
          <span className="text-forest-dark/60 dark:text-cream/60">
            Estimate uses category lifecycle averages
          </span>
        </div>

        {error ? <p className="text-xs text-spoil">{error}</p> : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            aria-label="Optional notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note (e.g. cooked into stir-fry)"
            className="min-w-[220px] flex-1 rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          />
          <button
            type="submit"
            className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
          >
            Record Entry
          </button>
        </div>
      </form>
    </section>
  );
};