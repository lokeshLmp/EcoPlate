import { INGREDIENT_CATEGORIES } from '@/constants';
import { IngredientCategory, PantryItemWithExpiry, WasteLogEntry } from '@/types';
import { addDaysToDateString, parseLocalDate, toLocalDateString } from '@/utils/date';

export interface SustainabilitySummary {
  managedCount: number;
  expiringSoonOrTodayCount: number;
  savedCount: number;
  discardedCount: number;
  savedKg: number;
  discardedKg: number;
  estimatedCo2eAvoidedKg: number;
  diversionRatePercent: number | null;
  hasSampleData: boolean;
  sampleLogCount: number;
  userLogCount: number;
}

export interface DailyTrendPoint {
  dateLabel: string;
  isoDate: string;
  savedKg: number;
  discardedKg: number;
}

export interface CategoryBreakdownPoint {
  category: IngredientCategory;
  savedKg: number;
  discardedKg: number;
  estimatedCo2eAvoidedKg: number;
}

export function computeSustainabilitySummary(
  pantryItems: PantryItemWithExpiry[],
  wasteLogs: WasteLogEntry[]
): SustainabilitySummary {
  let savedCount = 0;
  let discardedCount = 0;
  let savedKg = 0;
  let discardedKg = 0;
  let estimatedCo2eAvoidedKg = 0;
  let sampleLogCount = 0;
  let userLogCount = 0;

  for (const log of wasteLogs) {
    if (log.source === 'sample') sampleLogCount += 1;
    else userLogCount += 1;

    if (log.outcome === 'saved') {
      savedCount += 1;
      savedKg += log.normalizedKg;
      estimatedCo2eAvoidedKg += log.estimatedCo2eKg;
    } else {
      discardedCount += 1;
      discardedKg += log.normalizedKg;
    }
  }

  const totalMass = savedKg + discardedKg;
  const diversionRatePercent =
    totalMass > 0 ? Math.round((savedKg / totalMass) * 100) : null;

  const expiringSoonOrTodayCount = pantryItems.filter(
    (p) => p.expiryStatus === 'Use Soon' || p.expiryStatus === 'Expiring Today'
  ).length;

  return {
    managedCount: pantryItems.length,
    expiringSoonOrTodayCount,
    savedCount,
    discardedCount,
    savedKg: Number(savedKg.toFixed(2)),
    discardedKg: Number(discardedKg.toFixed(2)),
    estimatedCo2eAvoidedKg: Number(estimatedCo2eAvoidedKg.toFixed(2)),
    diversionRatePercent,
    hasSampleData: sampleLogCount > 0 || pantryItems.some((p) => p.id.startsWith('sample_')),
    sampleLogCount,
    userLogCount,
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
      ? parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' })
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