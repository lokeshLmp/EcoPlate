import { DayOfWeek } from '@/types';
import { WEEKDAY_LABELS } from '@/constants';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAY_FULL_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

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
 * Maps Date.getDay() (Sun=0..Sat=6) to EcoPlate's Monday-first DayOfWeek (0..6).
 */
export function getDayOfWeekIndex(date: Date = new Date()): DayOfWeek {
  const day = date.getDay();
  return (day === 0 ? 6 : day - 1) as DayOfWeek;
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

/**
 * Formats a 7-day range handling same-month, month-boundary, and year-boundary transitions.
 */
export function formatWeekRangeLabel(weekStartStr: string): string {
  const start = parseLocalDate(weekStartStr);
  const endStr = addDaysToDateString(weekStartStr, 6);
  const end = parseLocalDate(endStr);
  if (!start || !end) return `${weekStartStr} – ${endStr}`;

  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  if (sameMonth) {
    const startPart = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${startPart} – ${end.getDate()}, ${end.getFullYear()}`;
  }
  if (sameYear) {
    const startPart = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endPart = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${startPart} – ${endPart}, ${end.getFullYear()}`;
  }
  return `${formatDisplayDate(weekStartStr)} – ${formatDisplayDate(endStr)}`;
}

/**
 * Returns a human-readable relative label for a Monday week start date.
 */
export function getRelativeWeekLabel(
  weekStartStr: string,
  referenceDate: Date = new Date()
): string {
  const currentWeekStart = getWeekStartDate(referenceDate);
  const diffDays = diffCalendarDays(weekStartStr, parseLocalDate(currentWeekStart) ?? referenceDate);
  if (diffDays === null) return 'Selected Week';
  const diffWeeks = Math.round(diffDays / 7);
  if (diffWeeks === 0) return 'This Week';
  if (diffWeeks === 1) return 'Next Week';
  if (diffWeeks === -1) return 'Last Week';
  if (diffWeeks > 1) return `In ${diffWeeks} Weeks`;
  return `${Math.abs(diffWeeks)} Weeks Ago`;
}

export interface DayCalendarMeta {
  dayIndex: DayOfWeek;
  isoDate: string;
  weekdayShort: string;
  weekdayFull: string;
  dayNumber: string;
  monthShort: string;
  shortDateLabel: string;
  fullDateLabel: string;
  isToday: boolean;
}

/**
 * Builds calendar metadata for one day slot in a week.
 */
export function getDayCalendarInfo(
  weekStartStr: string,
  dayIndex: DayOfWeek,
  referenceDate: Date = new Date()
): DayCalendarMeta {
  const isoDate = addDaysToDateString(weekStartStr, dayIndex);
  const parsed = parseLocalDate(isoDate);
  const todayIso = toLocalDateString(referenceDate);

  return {
    dayIndex,
    isoDate,
    weekdayShort: WEEKDAY_LABELS[dayIndex],
    weekdayFull: WEEKDAY_FULL_NAMES[dayIndex],
    dayNumber: parsed ? String(parsed.getDate()) : isoDate.slice(-2),
    monthShort: parsed ? parsed.toLocaleDateString('en-US', { month: 'short' }) : '',
    shortDateLabel: formatShortDayDate(weekStartStr, dayIndex),
    fullDateLabel: parsed
      ? `${WEEKDAY_FULL_NAMES[dayIndex]}, ${parsed.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`
      : isoDate,
    isToday: isoDate === todayIso,
  };
}
