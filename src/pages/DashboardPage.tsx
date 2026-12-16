import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'motion/react';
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
import { useTheme } from '@/hooks/useTheme';
import { enrichPantryWithExpiry } from '@/services/inventory/expiryService';
import {
  buildCategoryBreakdown,
  buildMonthlyAggregation,
  buildRecentTrendSeries,
  computeSustainabilitySummary,
} from '@/services/sustainability/analyticsService';
import { ENVIRONMENTAL_METHODOLOGY_NOTES } from '@/data/sustainabilityFactors';
import { formatDisplayDate } from '@/utils/date';
import { formatQuantity } from '@/utils/units';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import {
  AnimatedMetric,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '@/components/common/MotionPrimitives';
import { WasteCalculatorForm } from '@/components/dashboard/WasteCalculatorForm';

type TrendRange = '7d' | '30d' | 'monthly';

const DashboardPage: React.FC = () => {
  const {
    loading,
    pantry,
    wasteLogs,
    preferences,
    addWasteLog,
    deleteWasteLog,
    loadSampleData,
    clearSampleData,
  } = useAppData();
  const { resolvedTheme } = useTheme();
  const prefersReduced = useReducedMotion();
  const [trendRange, setTrendRange] = useState<TrendRange>('7d');

  const enrichedPantry = useMemo(
    () => enrichPantryWithExpiry(pantry, preferences.useSoonDaysThreshold),
    [pantry, preferences.useSoonDaysThreshold]
  );

  const summary = useMemo(
    () => computeSustainabilitySummary(enrichedPantry, wasteLogs),
    [enrichedPantry, wasteLogs]
  );

  const trendChartData = useMemo(() => {
    if (trendRange === 'monthly') {
      return buildMonthlyAggregation(wasteLogs).map((m) => ({
        label: m.monthLabel,
        savedKg: m.savedKg,
        discardedKg: m.discardedKg,
      }));
    }
    const days = trendRange === '30d' ? 30 : 7;
    return buildRecentTrendSeries(wasteLogs, days).map((d) => ({
      label: d.dateLabel,
      savedKg: d.savedKg,
      discardedKg: d.discardedKg,
    }));
  }, [wasteLogs, trendRange]);
  const categoryBreakdown = useMemo(() => buildCategoryBreakdown(wasteLogs), [wasteLogs]);

  const isDark = resolvedTheme === 'dark';
  const axisColor = isDark ? '#C5D1C8' : '#334B3D';
  const gridColor = isDark ? '#274233' : '#D7CEBD';
  const tooltipStyle = {
    backgroundColor: isDark ? '#101C15' : '#FFFFFF',
    borderColor: isDark ? '#2E4C3B' : '#D7CEBD',
    borderRadius: '12px',
    color: isDark ? '#F4F1E8' : '#143222',
    fontSize: '12px',
  };

  const displayStats = summary.userOnly;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Sustainability Analytics & Waste Calculator"
        title="Impact Dashboard"
        description="Every chart and total below is computed directly from your local pantry inventory and recorded food-saving history."
        actions={
          !loading && summary.hasSampleData ? (
            <button
              type="button"
              onClick={() => void clearSampleData().catch(() => undefined)}
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 active:scale-[0.98] dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
            >
              Clear Sample Data
            </button>
          ) : !loading && wasteLogs.length === 0 ? (
            <button
              type="button"
              onClick={() => void loadSampleData().catch(() => undefined)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-white px-4 py-2 text-xs font-semibold text-forest-dark transition hover:bg-sand active:scale-[0.98] dark:border-white/15 dark:bg-[#17291F] dark:text-cream"
            >
              <Sprout className="h-4 w-4" aria-hidden="true" />
              Load Sample Data
            </button>
          ) : null
        }
      />

      {!loading && summary.hasSampleData ? (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <span>
            <strong>Sample baseline active:</strong> {summary.sampleLogCount} sample log(s) (
            {summary.sampleOnly.savedKg} kg saved, {summary.sampleOnly.discardedKg} kg discarded)
            are shown in the charts and history table, kept separate from your{' '}
            {summary.userLogCount} personal recorded log(s).
          </span>
          <button
            type="button"
            onClick={() => void clearSampleData().catch(() => undefined)}
            className="font-semibold underline"
          >
            Remove sample items
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Loading dashboard">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
          ))}
        </div>
      ) : (
        <>
          <StaggerGrid className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StaggerItem>
              <div className="h-full rounded-2xl border border-forest/15 bg-white p-5 shadow-xs transition hover:border-forest/25 dark:border-white/10 dark:bg-[#17291F]">
                <p className="text-xs text-forest-dark/65 dark:text-cream/65">Ingredients Managed</p>
                <p className="mt-1 font-serif text-3xl text-forest-dark dark:text-cream">
                  <AnimatedMetric value={summary.managedCount} />
                </p>
                <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
                  {summary.expiringSoonOrTodayCount} expiring soon/today
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full rounded-2xl border border-forest/15 bg-white p-5 shadow-xs transition hover:border-forest/25 dark:border-white/10 dark:bg-[#17291F]">
                <p className="text-xs text-forest-dark/65 dark:text-cream/65">
                  Your Recorded Food Saved
                </p>
                <p className="mt-1 font-serif text-3xl text-emerald-700 dark:text-lime">
                  <AnimatedMetric value={displayStats.savedKg} decimals={2} suffix=" kg" />
                </p>
                <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
                  {displayStats.rescuedFromExpiryCount} rescued from expiry (
                  {displayStats.rescuedFromExpiryKg} kg) • {displayStats.ordinarySavedCount} routine
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full rounded-2xl border border-forest/15 bg-white p-5 shadow-xs transition hover:border-forest/25 dark:border-white/10 dark:bg-[#17291F]">
                <p className="text-xs text-forest-dark/65 dark:text-cream/65">
                  Your Est. CO2e Avoided
                </p>
                <p className="mt-1 font-serif text-3xl text-forest-dark dark:text-cream">
                  <AnimatedMetric value={displayStats.estimatedCo2eAvoidedKg} decimals={2} suffix=" kg" />
                </p>
                <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
                  Category-average estimate
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full rounded-2xl border border-forest/15 bg-white p-5 shadow-xs transition hover:border-forest/25 dark:border-white/10 dark:bg-[#17291F]">
                <p className="text-xs text-forest-dark/65 dark:text-cream/65">Your Diversion Rate</p>
                <p className="mt-1 font-serif text-3xl text-forest-dark dark:text-cream">
                  {displayStats.diversionRatePercent !== null ? (
                    <AnimatedMetric value={displayStats.diversionRatePercent} suffix="%" />
                  ) : (
                    '—'
                  )}
                </p>
                <p className="mt-1 text-xs text-forest-dark/65 dark:text-cream/65">
                  {displayStats.discardedKg} kg discarded ({displayStats.discardedCount})
                </p>
              </div>
            </StaggerItem>
          </StaggerGrid>

          <RevealSection className="mb-8 grid gap-6 lg:grid-cols-12">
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
          </RevealSection>

          {wasteLogs.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No food-saving history logged yet"
              description="Use the Food Waste Calculator above or mark ingredients as Used / Discarded from your Pantry to build real trend charts."
            />
          ) : (
            <RevealSection className="space-y-8">
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#17291F]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-xl text-forest-dark dark:text-cream">
                      {trendRange === '7d'
                        ? 'Last 7 Days (kg)'
                        : trendRange === '30d'
                          ? 'Last 30 Days (kg)'
                          : 'Monthly Totals (kg)'}
                    </h3>
                    <div
                      role="group"
                      aria-label="Select trend chart range"
                      className="inline-flex rounded-xl border border-forest/15 bg-cream p-0.5 dark:border-white/10 dark:bg-[#101C15]"
                    >
                      {(
                        [
                          { id: '7d', label: '7 Days' },
                          { id: '30d', label: '30 Days' },
                          { id: 'monthly', label: 'Monthly' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTrendRange(opt.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                            trendRange === opt.id
                              ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                              : 'text-forest-dark/70 hover:text-forest-dark dark:text-cream/70'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trendChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="label" stroke={axisColor} fontSize={11} />
                        <YAxis stroke={axisColor} fontSize={11} unit=" kg" />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend />
                        <Bar
                          dataKey="savedKg"
                          name="Saved (kg)"
                          fill="#1E4D35"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={!prefersReduced}
                        />
                        <Bar
                          dataKey="discardedKg"
                          name="Discarded (kg)"
                          fill="#DC2626"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={!prefersReduced}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#17291F]">
                  <h3 className="font-serif text-xl text-forest-dark dark:text-cream">
                    Category Breakdown (kg)
                  </h3>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="category" stroke={axisColor} fontSize={11} />
                        <YAxis stroke={axisColor} fontSize={11} unit=" kg" />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend />
                        <Bar
                          dataKey="savedKg"
                          name="Saved (kg)"
                          fill="#6D9B14"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={!prefersReduced}
                        />
                        <Bar
                          dataKey="discardedKg"
                          name="Discarded (kg)"
                          fill="#D97706"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={!prefersReduced}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#17291F]">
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
                        <tr key={log.id} className="transition-colors hover:bg-cream/50 dark:hover:bg-white/5">
                          <td className="py-3 pr-4 font-mono text-xs">
                            {formatDisplayDate(log.date)}
                          </td>
                          <td className="py-3 pr-4 font-medium text-forest-dark dark:text-cream">
                            {log.itemName}
                          </td>
                          <td className="py-3 pr-4 text-xs">{log.category}</td>
                          <td className="py-3 pr-4 font-mono text-xs">
                            {formatQuantity(log.quantity, log.unit)} ({log.normalizedKg} kg)
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-wrap gap-1.5">
                              <Badge variant={log.outcome === 'saved' ? 'fresh' : 'expired'}>
                                {log.outcome === 'saved' ? 'Saved' : 'Discarded'}
                              </Badge>
                              {log.rescuedFromExpiry ? (
                                <Badge variant="today">Rescued</Badge>
                              ) : null}
                            </div>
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
                              onClick={() => void deleteWasteLog(log.id).catch(() => undefined)}
                              className="rounded-lg p-1.5 text-spoil/80 transition hover:bg-red-50 hover:text-spoil active:scale-95 dark:hover:bg-red-950/50"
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
            </RevealSection>
          )}
        </>
      )}
    </div>
  );
};

export default DashboardPage;