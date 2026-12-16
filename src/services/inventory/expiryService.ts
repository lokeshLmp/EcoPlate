import { ExpiryStatus, PantryItem, PantryItemWithExpiry } from '@/types';
import { diffCalendarDays } from '@/utils/date';

export interface ExpirySummary {
  total: number;
  expired: number;
  expiringToday: number;
  useSoon: number;
  fresh: number;
}

export function classifyExpiry(
  expiryDate: string,
  useSoonDaysThreshold = 3,
  referenceDate: Date = new Date()
): { status: ExpiryStatus; daysUntilExpiry: number } {
  const diff = diffCalendarDays(expiryDate, referenceDate);
  if (diff === null) {
    return { status: 'Expired', daysUntilExpiry: -1 };
  }
  if (diff < 0) {
    return { status: 'Expired', daysUntilExpiry: diff };
  }
  if (diff === 0) {
    return { status: 'Expiring Today', daysUntilExpiry: 0 };
  }
  if (diff <= useSoonDaysThreshold) {
    return { status: 'Use Soon', daysUntilExpiry: diff };
  }
  return { status: 'Fresh', daysUntilExpiry: diff };
}

export function enrichPantryWithExpiry(
  items: PantryItem[],
  useSoonDaysThreshold = 3,
  referenceDate: Date = new Date()
): PantryItemWithExpiry[] {
  return items.map((item) => {
    const { status, daysUntilExpiry } = classifyExpiry(
      item.expiryDate,
      useSoonDaysThreshold,
      referenceDate
    );
    return {
      ...item,
      expiryStatus: status,
      daysUntilExpiry,
    };
  });
}

export function summarizeExpiry(items: PantryItemWithExpiry[]): ExpirySummary {
  const summary: ExpirySummary = {
    total: items.length,
    expired: 0,
    expiringToday: 0,
    useSoon: 0,
    fresh: 0,
  };
  for (const item of items) {
    switch (item.expiryStatus) {
      case 'Expired':
        summary.expired += 1;
        break;
      case 'Expiring Today':
        summary.expiringToday += 1;
        break;
      case 'Use Soon':
        summary.useSoon += 1;
        break;
      case 'Fresh':
        summary.fresh += 1;
        break;
    }
  }
  return summary;
}

export type PantrySortOption = 'expiry-asc' | 'name-asc' | 'category-asc' | 'newest';

export function sortPantryItems(
  items: PantryItemWithExpiry[],
  sortBy: PantrySortOption
): PantryItemWithExpiry[] {
  const copy = [...items];
  switch (sortBy) {
    case 'expiry-asc':
      return copy.sort((a, b) => {
        if (a.daysUntilExpiry !== b.daysUntilExpiry) {
          return a.daysUntilExpiry - b.daysUntilExpiry;
        }
        if (Boolean(a.isPriority) !== Boolean(b.isPriority)) {
          return a.isPriority ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'category-asc':
      return copy.sort((a, b) =>
        a.category === b.category
          ? a.daysUntilExpiry - b.daysUntilExpiry
          : a.category.localeCompare(b.category)
      );
    case 'newest':
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export function formatDaysRemainingLabel(daysUntilExpiry: number): string {
  if (daysUntilExpiry < -1) return `${Math.abs(daysUntilExpiry)} days overdue`;
  if (daysUntilExpiry === -1) return 'Expired yesterday';
  if (daysUntilExpiry === 0) return 'Expires today';
  if (daysUntilExpiry === 1) return '1 day left';
  return `${daysUntilExpiry} days left`;
}