import { INGREDIENT_CATEGORIES } from '@/constants';
import { IngredientCategory, PantryItemWithExpiry, WasteLogEntry } from '@/types';
import { addDaysToDateString, parseLocalDate, toLocalDateString } from '@/utils/date';

export interface OutcomeTotals {
  savedCount: number;
  rescuedFromExpiryCount: number;
  ordinarySavedCount: number;
  discardedCount: number;
  savedKg: number;
  rescuedFromExpiryKg: number;
  discardedKg: number;
  estimatedCo2eAvoidedKg: number;
  diversionRatePercent: number | null;
}

export interface SustainabilitySummary extends OutcomeTotals {
  managedCount: number;
  expiringSoonOrTodayCount: number;
  hasSampleData: boolean;
  sampleLogCount: number;
  userLogCount: number;
  userOnly: OutcomeTotals;
  sampleOnly: OutcomeTotals;
}

export interface DailyTrendPoint {
  dateLabel: string;
  isoDate: string;
  savedKg: number;
  discardedKg: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  monthLabel: string;
  savedKg: number;
  discardedKg: number;
  estimatedCo2eAvoidedKg: number;
}

export interface CategoryBreakdownPoint {
  category: IngredientCategory;
  savedKg: number;
  discardedKg: number;
  estimatedCo2eAvoidedKg: number;
}

function summarizeLogs(logs: WasteLogEntry[]): OutcomeTotals {
  let savedCount = 0;
  let rescuedFromExpiryCount = 0;
  let ordinarySavedCount = 0;
  let discardedCount = 0;
  let savedKg = 0;
  let rescuedFromExpiryKg = 0;
  let discardedKg = 0;
  let estimatedCo2eAvoidedKg = 0;

  for (const log of logs) {
    if (log.outcome === 'saved') {
      savedCount += 1;
      savedKg += log.normalizedKg;
      estimatedCo2eAvoidedKg += log.estimatedCo2eKg;
      if (log.rescuedFromExpiry) {
        rescuedFromExpiryCount += 1;
        rescuedFromExpiryKg += log.normalizedKg;
      } else {
        ordinarySavedCount += 1;
      }
    } else {
      discardedCount += 1;
      discardedKg += log.normalizedKg;
    }
  }

  const totalMass = savedKg + discardedKg;
  const diversionRatePercent =
    totalMass > 0 ? Math.round((savedKg / totalMass) * 100) : null;

  return {
    savedCount,
    rescuedFromExpiryCount,
    ordinarySavedCount,
    discardedCount,
    savedKg: Number(savedKg.toFixed(2)),
    rescuedFromExpiryKg: Number(rescuedFromExpiryKg.toFixed(2)),
    discardedKg: Number(discardedKg.toFixed(2)),
    estimatedCo2eAvoidedKg: Number(estimatedCo2eAvoidedKg.toFixed(2)),
    diversionRatePercent,
  };
}

export function computeSustainabilitySummary(
  pantryItems: PantryItemWithExpiry[],
  wasteLogs: WasteLogEntry[]
): SustainabilitySummary {
  const userLogs = wasteLogs.filter((w) => w.source !== 'sample');
  const sampleLogs = wasteLogs.filter((w) => w.source === 'sample');

  const combined = summarizeLogs(wasteLogs);
  const userOnly = summarizeLogs(userLogs);
  const sampleOnly = summarizeLogs(sampleLogs);

  const expiringSoonOrTodayCount = pantryItems.filter(
    (p) => p.expiryStatus === 'Use Soon' || p.expiryStatus === 'Expiring Today'
  ).length;

  return {
    ...combined,
    managedCount: pantryItems.length,
    expiringSoonOrTodayCount,
    hasSampleData: sampleLogs.length > 0 || pantryItems.some((p) => p.id.startsWith('sample_')),
    sampleLogCount: sampleLogs.length,
    userLogCount: userLogs.length,
    userOnly,
    sampleOnly,
  };
}

export function buildRecentTrendSeries(
  wasteLogs: WasteLogEntry[],
  days = 7,
  referenceDate: Date = new Date()
): DailyTrendPoint[] {
  const today = toLocalDateString(referenceDate);
  const byDate = new Map<string, { savedKg: number; discardedKg: number }>();

  for (const log of wasteLogs) {
    const cur = byDate.get(log.date) ?? { savedKg: 0, discardedKg: 0 };
    if (log.outcome === 'saved') cur.savedKg += log.normalizedKg;
    else cur.discardedKg += log.normalizedKg;
    byDate.set(log.date, cur);
  }

  const points: DailyTrendPoint[] = [];
  for (let offset = -(days - 1); offset <= 0; offset += 1) {
    const isoDate = addDaysToDateString(today, offset);
    const parsed = parseLocalDate(isoDate);
    const dateLabel = parsed
      ? days <= 7
        ? parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' })
        : parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : isoDate;
    const entry = byDate.get(isoDate) ?? { savedKg: 0, discardedKg: 0 };
    points.push({
      isoDate,
      dateLabel,
      savedKg: Number(entry.savedKg.toFixed(2)),
      discardedKg: Number(entry.discardedKg.toFixed(2)),
    });
  }
  return points;
}

export function buildMonthlyAggregation(wasteLogs: WasteLogEntry[]): MonthlyTrendPoint[] {
  const byMonth = new Map<
    string,
    { savedKg: number; discardedKg: number; estimatedCo2eAvoidedKg: number }
  >();

  for (const log of wasteLogs) {
    const parsed = parseLocalDate(log.date);
    const monthKey = parsed
      ? `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`
      : log.date.slice(0, 7);
    const cur = byMonth.get(monthKey) ?? {
      savedKg: 0,
      discardedKg: 0,
      estimatedCo2eAvoidedKg: 0,
    };
    if (log.outcome === 'saved') {
      cur.savedKg += log.normalizedKg;
      cur.estimatedCo2eAvoidedKg += log.estimatedCo2eKg;
    } else {
      cur.discardedKg += log.normalizedKg;
    }
    byMonth.set(monthKey, cur);
  }

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, totals]) => {
      const [yStr, mStr] = monthKey.split('-');
      const d = new Date(Number(yStr), Number(mStr) - 1, 1);
      const monthLabel = Number.isNaN(d.getTime())
        ? monthKey
        : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      return {
        monthKey,
        monthLabel,
        savedKg: Number(totals.savedKg.toFixed(2)),
        discardedKg: Number(totals.discardedKg.toFixed(2)),
        estimatedCo2eAvoidedKg: Number(totals.estimatedCo2eAvoidedKg.toFixed(2)),
      };
    });
}

export function buildCategoryBreakdown(wasteLogs: WasteLogEntry[]): CategoryBreakdownPoint[] {
  const map = new Map<IngredientCategory, CategoryBreakdownPoint>();
  for (const cat of INGREDIENT_CATEGORIES) {
    map.set(cat, {
      category: cat,
      savedKg: 0,
      discardedKg: 0,
      estimatedCo2eAvoidedKg: 0,
    });
  }

  for (const log of wasteLogs) {
    const bucket = map.get(log.category);
    if (!bucket) continue;
    if (log.outcome === 'saved') {
      bucket.savedKg = Number((bucket.savedKg + log.normalizedKg).toFixed(2));
      bucket.estimatedCo2eAvoidedKg = Number(
        (bucket.estimatedCo2eAvoidedKg + log.estimatedCo2eKg).toFixed(2)
      );
    } else {
      bucket.discardedKg = Number((bucket.discardedKg + log.normalizedKg).toFixed(2));
    }
  }

  return Array.from(map.values()).filter(
    (point) => point.savedKg > 0 || point.discardedKg > 0
  );
}