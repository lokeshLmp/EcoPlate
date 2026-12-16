const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formats a Date object as local YYYY-MM-DD without UTC timezone drift.
 */
export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD string into a local midnight Date, or returns null if invalid.
 */
export function parseLocalDate(dateStr: string): Date | null {
  if (!ISO_DATE_RE.test(dateStr)) return null;
  const [yStr, mStr, dStr] = dateStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const parsed = new Date(y, m - 1, d);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

/**
 * Returns whole calendar days between referenceDate (default today) and targetDateStr.
 * Negative means past/expired, 0 means today, positive means days remaining.
 */
export function diffCalendarDays(targetDateStr: string, referenceDate: Date = new Date()): number | null {
  const target = parseLocalDate(targetDateStr);
  if (!target) return null;
  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - refMidnight.getTime()) / msPerDay);
}

/**
 * Adds a signed number of days to a YYYY-MM-DD string.
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const base = parseLocalDate(dateStr) ?? new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toLocalDateString(next);
}

/**
 * Returns the Monday (YYYY-MM-DD) of the week containing the provided date.
 */
export function getWeekStartDate(date: Date = new Date()): string {
  const day = date.getDay(); // 0=Sun .. 6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + diffToMonday);
  return toLocalDateString(monday);
}

/**
 * Formats YYYY-MM-DD into a concise readable label such as "Dec 16, 2026".
 */
export function formatDisplayDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDayDate(weekStartStr: string, dayOffset: number): string {
  const target = addDaysToDateString(weekStartStr, dayOffset);
  const parsed = parseLocalDate(target);
  if (!parsed) return target;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}