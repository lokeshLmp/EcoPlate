import React, { useId, useRef, useState } from 'react';
import {
  Database,
  Download,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Upload,
} from 'lucide-react';
import { STORAGE_SCHEMA_VERSION } from '@/constants';
import {
  CATEGORY_CO2E_PER_KG,
  ENVIRONMENTAL_METHODOLOGY_NOTES,
} from '@/data/sustainabilityFactors';
import { useAppData } from '@/hooks/useAppData';
import { useTheme } from '@/hooks/useTheme';
import { Theme } from '@/types';
import { toLocalDateString } from '@/utils/date';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/common/Badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DraftNumberInput } from '@/components/common/DraftNumberInput';

const MAX_IMPORT_BYTES = 5_000_000;

const SystemPage: React.FC = () => {
  const formId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { theme, setTheme } = useTheme();
  const {
    loading,
    storageMode,
    pantry,
    mealPlans,
    shoppingList,
    wasteLogs,
    preferences,
    updatePreferences,
    loadSampleData,
    clearSampleData,
    exportAllData,
    importAllData,
    resetAllData,
  } = useAppData();

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleExport = async () => {
    try {
      const payload = await exportAllData();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ecoplate-backup-${toLocalDateString()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatusMessage({
        type: 'success',
        text: 'Exported your EcoPlate data backup as JSON.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to export backup file.',
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size === 0 || file.size > MAX_IMPORT_BYTES) {
      setStatusMessage({
        type: 'error',
        text: 'Backup file is empty or exceeds the 5 MB safety limit.',
      });
      return;
    }

    try {
      const text = await file.text();
      const result = await importAllData(text);
      if (!result.ok) {
        setStatusMessage({
          type: 'error',
          text: result.error ?? 'Failed to import backup file.',
        });
      } else {
        setStatusMessage({
          type: 'success',
          text: 'Backup imported and validated successfully.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to read the selected file.',
      });
    }
  };

  const handleSampleToggle = async (action: 'load' | 'clear') => {
    try {
      if (action === 'load') {
        await loadSampleData();
        setStatusMessage({ type: 'success', text: 'Loaded sample kitchen dataset.' });
      } else {
        await clearSampleData();
        setStatusMessage({ type: 'success', text: 'Cleared sample kitchen items.' });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed updating sample dataset.',
      });
    }
  };

  const handleReset = async () => {
    setConfirmResetOpen(false);
    try {
      await resetAllData();
      setStatusMessage({
        type: 'success',
        text: 'All local EcoPlate data has been cleared.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed clearing local EcoPlate data.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Local-First Data & Methodology"
        title="Data, Backups & Transparency"
        description="Manage browser storage, export or restore JSON backups, configure household preferences, and review environmental calculation assumptions."
      />

      {statusMessage ? (
        <div
          role="status"
          className={`mb-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2" aria-label="Loading storage status">
          <div className="h-64 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
          <div className="h-64 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-forest/15 bg-white p-6 dark:border-white/10 dark:bg-[#17291F]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-forest dark:text-lime" aria-hidden="true" />
                <h2 className="font-serif text-2xl text-forest-dark dark:text-cream">
                  Local Browser Storage
                </h2>
              </div>
              <Badge variant="accent">
                {storageMode === 'indexeddb' ? 'IndexedDB' : 'localStorage Fallback'} • v
                {STORAGE_SCHEMA_VERSION}
              </Badge>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-forest-dark/75 dark:text-cream/75">
              Your pantry inventory, meal plans, shopping list, and waste history are stored locally
              on this browser. EcoPlate has no cloud database and does{' '}
              <strong>not automatically synchronize between devices</strong>. Use Export Backup to
              transfer or archive your records.
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-cream p-3 dark:bg-[#101C15]">
                <dt className="text-xs text-forest-dark/65 dark:text-cream/65">Pantry</dt>
                <dd className="mt-0.5 font-serif text-xl text-forest-dark dark:text-cream">
                  {pantry.length}
                </dd>
              </div>
              <div className="rounded-xl bg-cream p-3 dark:bg-[#101C15]">
                <dt className="text-xs text-forest-dark/65 dark:text-cream/65">Meals</dt>
                <dd className="mt-0.5 font-serif text-xl text-forest-dark dark:text-cream">
                  {mealPlans.length}
                </dd>
              </div>
              <div className="rounded-xl bg-cream p-3 dark:bg-[#101C15]">
                <dt className="text-xs text-forest-dark/65 dark:text-cream/65">Shopping</dt>
                <dd className="mt-0.5 font-serif text-xl text-forest-dark dark:text-cream">
                  {shoppingList.length}
                </dd>
              </div>
              <div className="rounded-xl bg-cream p-3 dark:bg-[#101C15]">
                <dt className="text-xs text-forest-dark/65 dark:text-cream/65">Waste Logs</dt>
                <dd className="mt-0.5 font-serif text-xl text-forest-dark dark:text-cream">
                  {wasteLogs.length}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export JSON Backup
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-forest/20 px-4 py-2.5 text-xs font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Import JSON Backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Import EcoPlate JSON backup file"
                className="hidden"
                onChange={(e) => void handleImportFile(e)}
              />

              {preferences.sampleDataLoaded ? (
                <button
                  type="button"
                  onClick={() => void handleSampleToggle('clear')}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
                >
                  Clear Sample Data
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSampleToggle('load')}
                  className="inline-flex items-center gap-2 rounded-xl border border-forest/20 px-4 py-2.5 text-xs font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
                >
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                  Load Sample Kitchen
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-xs font-semibold text-spoil transition hover:bg-red-50 dark:border-red-900/60 dark:hover:bg-red-950/40"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset All Data
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-forest/15 bg-white p-6 dark:border-white/10 dark:bg-[#17291F]">
            <h2 className="font-serif text-2xl text-forest-dark dark:text-cream">
              Preferences &amp; Security
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor={`${formId}-theme`}
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
                >
                  Appearance Theme
                </label>
                <select
                  id={`${formId}-theme`}
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as Theme)}
                  className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
                >
                  <option value="system">System Default</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${formId}-threshold`}
                    className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
                  >
                    &ldquo;Use Soon&rdquo; Window (Days)
                  </label>
                  <DraftNumberInput
                    id={`${formId}-threshold`}
                    value={preferences.useSoonDaysThreshold}
                    min={1}
                    max={14}
                    step={1}
                    integer
                    onCommit={(num) => updatePreferences({ useSoonDaysThreshold: num })}
                    className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${formId}-servings`}
                    className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
                  >
                    Default Meal Servings
                  </label>
                  <DraftNumberInput
                    id={`${formId}-servings`}
                    value={preferences.defaultHouseholdServings}
                    min={1}
                    max={12}
                    step={1}
                    integer
                    onCommit={(num) => updatePreferences({ defaultHouseholdServings: num })}
                    className="mt-1.5 w-full rounded-xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-forest/10 bg-cream/70 p-4 dark:border-white/10 dark:bg-[#101C15]/80">
              <div className="flex items-center gap-2 text-forest dark:text-lime">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Zero-Credential Static Architecture
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-forest-dark/75 dark:text-cream/75">
                EcoPlate operates entirely client-side with deterministic recipe matching, calendar
                expiry rules, and curated culinary substitutions. No third-party AI API keys or
                secret credentials are embedded in or required by this deployment.
              </p>
            </div>
          </section>
        </div>
      )}

      <section className="mt-6 rounded-2xl border border-forest/15 bg-white p-6 dark:border-white/10 dark:bg-[#17291F]">
        <h2 className="font-serif text-2xl text-forest-dark dark:text-cream">
          Environmental Calculation Methodology
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-forest-dark/75 dark:text-cream/75">
          {ENVIRONMENTAL_METHODOLOGY_NOTES.baselineSummary}{' '}
          {ENVIRONMENTAL_METHODOLOGY_NOTES.unitAssumptions}{' '}
          {ENVIRONMENTAL_METHODOLOGY_NOTES.caveat}
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-forest/10 text-xs uppercase text-forest-dark/60 dark:border-white/10 dark:text-cream/60">
                <th className="py-2 pr-4">Food Category</th>
                <th className="py-2 pr-4">Estimated Factor (kg CO2e / kg food)</th>
                <th className="py-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10 dark:divide-white/10">
              {Object.entries(CATEGORY_CO2E_PER_KG).map(([category, factor]) => (
                <tr key={category}>
                  <td className="py-2.5 pr-4 font-medium text-forest-dark dark:text-cream">
                    {category}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{factor.toFixed(1)} kg CO2e/kg</td>
                  <td className="py-2.5 text-xs text-forest-dark/70 dark:text-cream/70">
                    Broad category-average lifecycle baseline
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset All Local EcoPlate Data?"
        description="This permanently clears your pantry items, planned meals, shopping list, and waste history from this browser. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Reset Everything"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => void handleReset()}
      />
    </div>
  );
};

export default SystemPage;