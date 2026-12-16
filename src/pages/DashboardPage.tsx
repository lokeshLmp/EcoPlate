import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Info, Sprout, Trash2 } from 'lucide-react';
import { useAppData } from '@/hooks/useAppData';
import { enrichPantryWithExpiry } from '@/services/inventory/expiryService';
import {
  buildCategoryBreakdown,
  buildRecentTrendSeries,
  computeSustainabilitySummary,
} from '@/services/sustainability/analyticsService';
import { ENVIRONMENTAL_METHODOLOGY_NOTES } from '@/data/sustainabilityFactors';
import { formatDisplayDate } from '@/utils/date';
import { formatQuantity } from '@/utils/units';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { WasteCalculatorForm } from '@/components/dashboard/WasteCalculatorForm';

const DashboardPage: React.FC = () => {
  const {
    pantry,
    wasteLogs,
    preferences,
    addWasteLog,
    deleteWasteLog,
    loadSampleData,
    clearSampleData,
  } = useAppData();

  const enrichedPantry = useMemo(
    () => enrichPantryWithExpiry(pantry, preferences.useSoonDaysThreshold),
    [pantry, preferences.useSoonDaysThreshold]
  );

  const summary = useMemo(
    () => computeSustainabilitySummary(enrichedPantry, wasteLogs),
    [enrichedPantry, wasteLogs]
  );

  const trendSeries = useMemo(() => buildRecentTrendSeries(wasteLogs, 7), [wasteLogs]);
  const categoryBreakdown = useMemo(() => buildCategoryBreakdown(wasteLogs), [wasteLogs]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Sustainability Analytics & Waste Calculator"
        title="Impact Dashboard"
        description="Every chart and total below is computed directly from your local pantry inventory and recorded food-saving history."
        actions={
          summary.hasSampleData ? (
            <button
              type="button"
              onClick={() => void clearSampleData()}
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
            >
              Clear Sample Data
            </button>
          ) : wasteLogs.length === 0 ? (
            <button
              type="button"
              onClick={() => void loadSampleData()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-white px-4 py-2 text-xs font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
            >
              <Sprout className="h-4 w-4" aria-hidden="true" />
              Load Sample Data
            </button>
          ) : null
        }
      />

      {summary.hasSampleData ? (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <span>
            <strong>Sample baseline active:</strong> {summary.sampleLogCount} sample log(s) and
            sample pantry entries are currently included alongside {summary.userLogCount} user-recorded
            log(s).
          </span>
          <button
            type="button"
            onClick={() => void clearSampleData()}
            className="font-semibold underline"
          >
            Remove sample items
          </button>
        </div>
      ) : null}

      {/* Summary Cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-forest/15 bg-white p-5 dark:border-white/10 dark:bg-[#17291F]">
          <p className="text-xs text-forest-dark/65 dark:text-cream/65">Ingredients Managed</p>
          <p className="mt-1 font-serif text-3xl text-forest-dark dark:text-cream">
            {summary.managedCount}
          </p>
          <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
            {summary.expiringSoonOrTodayCount} expiring soon/today
          </p>
        </div>

        <div className="rounded-2xl border border-forest/15 bg-white p-5 dark:border-white/10 dark:bg-[#17291F]">
          <p className="text-xs text-forest-dark/65 dark:text-cream/65">Food Saved</p>
          <p className="mt-1 font-serif text-3xl text-emerald-700 dark:text-lime">
            {summary.savedKg} kg
          </p>
          <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
            {summary.savedCount} saved event(s)
          </p>
        </div>

        <div className="rounded-2xl border border-forest/15 bg-white p-5 dark:border-white/10 dark:bg-[#17291F]">
          <p className="text-xs text-forest-dark/65 dark:text-cream/65">Estimated CO2e Avoided</p>
          <p className="mt-1 font-serif text-3xl text-forest-dark dark:text-cream">
            {summary.estimatedCo2eAvoidedKg} kg
          </p>
          <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
            Category-average estimate
          </p>
        </div>

        <div className="rounded-2xl border border-forest/15 bg-white p-5 dark:border-white/10 dark:bg-[#17291F]">
          <p className="text-xs text-forest-dark/65 dark:text-cream/65">Diversion Rate</p>
          <p className="mt-1 font-serif text-3xl text-forest-dark dark:text-cream">
            {summary.diversionRatePercent !== null ? `${summary.diversionRatePercent}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
            {summary.discardedKg} kg discarded ({summary.discardedCount})
          </p>
        </div>
      </div>

      {/* Calculator & Methodology */}
      <div className="mb-8 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <WasteCalculatorForm onSubmit={addWasteLog} />
        </div>
        <aside className="rounded-2xl border border-forest/15 bg-sand/50 p-6 lg:col-span-4 dark:border-white/10 dark:bg-[#14231A]">
          <div className="flex items-center gap-2 text-forest dark:text-lime">
            <Info className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">
              Estimation Methodology
            </h2>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-forest-dark/80 dark:text-cream/80">
            {ENVIRONMENTAL_METHODOLOGY_NOTES.baselineSummary}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-forest-dark/80 dark:text-cream/80">
            {ENVIRONMENTAL_METHODOLOGY_NOTES.unitAssumptions}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-forest-dark/70 dark:text-cream/70">
            {ENVIRONMENTAL_METHODOLOGY_NOTES.caveat}
          </p>
          <Link
            to="/system"
            className="mt-4 inline-block text-xs font-semibold text-forest underline dark:text-lime"
          >
            View full emission factors &amp; assumptions
          </Link>
        </aside>
      </div>

      {/* Charts */}
      {wasteLogs.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No food-saving history logged yet"
          description="Use the Food Waste Calculator above or mark ingredients as Used / Discarded from your Pantry to build real trend charts."
        />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-forest/15 bg-white p-6 dark:border-white/10 dark:bg-[#17291F]">
              <h3 className="font-serif text-xl text-forest-dark dark:text-cream">
                Last 7 Days: Saved vs. Discarded (kg)
              </h3>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#D7CEBD" vertical={false} />
                    <XAxis dataKey="dateLabel" fontSize={11} />
                    <YAxis fontSize={11} unit=" kg" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="savedKg" name="Saved (kg)" fill="#1E4D35" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="discardedKg"
                      name="Discarded (kg)"
                      fill="#DC2626"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-forest/15 bg-white p-6 dark:border-white/10 dark:bg-[#17291F]">
              <h3 className="font-serif text-xl text-forest-dark dark:text-cream">
                Category Breakdown (kg)
              </h3>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#D7CEBD" vertical={false} />
                    <XAxis dataKey="category" fontSize={11} />
                    <YAxis fontSize={11} unit=" kg" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="savedKg" name="Saved (kg)" fill="#6D9B14" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="discardedKg"
                      name="Discarded (kg)"
                      fill="#D97706"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* History Log */}
          <section className="rounded-2xl border border-forest/15 bg-white p-6 dark:border-white/10 dark:bg-[#17291F]">
            <h3 className="font-serif text-xl text-forest-dark dark:text-cream">
              Food-Saving History ({wasteLogs.length})
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-forest/10 text-xs uppercase text-forest-dark/60 dark:border-white/10 dark:text-cream/60">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Item</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Outcome</th>
                    <th className="py-2 pr-4">Est. CO2e</th>
                    <th className="py-2 pr-4">Origin</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest/10 dark:divide-white/10">
                  {wasteLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 pr-4 font-mono text-xs">{formatDisplayDate(log.date)}</td>
                      <td className="py-3 pr-4 font-medium text-forest-dark dark:text-cream">
                        {log.itemName}
                      </td>
                      <td className="py-3 pr-4 text-xs">{log.category}</td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {formatQuantity(log.quantity, log.unit)} ({log.normalizedKg} kg)
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={log.outcome === 'saved' ? 'fresh' : 'expired'}>
                          {log.outcome === 'saved' ? 'Saved' : 'Discarded'}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{log.estimatedCo2eKg} kg</td>
                      <td className="py-3 pr-4">
                        <Badge variant={log.source === 'sample' ? 'soon' : 'neutral'}>
                          {log.source === 'sample' ? 'Sample' : 'Recorded'}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          aria-label={`Delete log entry for ${log.itemName}`}
                          onClick={() => void deleteWasteLog(log.id)}
                          className="rounded-lg p-1.5 text-spoil/80 transition hover:bg-red-50 hover:text-spoil dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;