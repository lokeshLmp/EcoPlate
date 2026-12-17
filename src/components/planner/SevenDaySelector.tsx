import React, { useRef } from 'react';
import { DayOfWeek } from '@/types';
import { DayCalendarMeta } from '@/utils/date';

interface SevenDaySelectorProps {
  days: DayCalendarMeta[];
  selectedDayIndex: DayOfWeek;
  mealCountsByDay: Record<DayOfWeek, number>;
  onSelectDay: (dayIndex: DayOfWeek) => void;
}

export const SevenDaySelector: React.FC<SevenDaySelectorProps> = ({
  days,
  selectedDayIndex,
  mealCountsByDay,
  onSelectDay,
}) => {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % days.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + days.length) % days.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = days.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const targetDay = days[nextIdx];
      if (targetDay) {
        onSelectDay(targetDay.dayIndex);
        buttonRefs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div className="rounded-2xl border border-forest/15 bg-white p-2 sm:p-3 dark:border-white/10 dark:bg-[#17291F]">
      <div
        role="tablist"
        aria-label="Days of the week"
        className="flex snap-x gap-2 overflow-x-auto pb-1 md:grid md:grid-cols-7 md:overflow-visible md:pb-0"
      >
        {days.map((day, idx) => {
          const isSelected = day.dayIndex === selectedDayIndex;
          const mealCount = mealCountsByDay[day.dayIndex] ?? 0;

          return (
            <button
              key={day.isoDate}
              ref={(el) => {
                buttonRefs.current[idx] = el;
              }}
              id={`planner-day-tab-${day.dayIndex}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="planner-daily-schedule"
              aria-label={`${day.fullDateLabel}${day.isToday ? ', Today' : ''}, ${mealCount} ${mealCount === 1 ? 'meal' : 'meals'} scheduled`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelectDay(day.dayIndex)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`group relative flex min-w-[96px] shrink-0 snap-start flex-col items-start rounded-xl border p-3 text-left transition md:min-w-0 ${
                isSelected
                  ? 'border-forest bg-forest text-cream shadow-sm dark:border-lime dark:bg-lime dark:text-forest-dark'
                  : day.isToday
                    ? 'border-lime-deep/50 bg-sprout/40 text-forest-dark hover:bg-sprout/75 dark:border-lime/45 dark:bg-forest/40 dark:text-cream dark:hover:bg-forest/65'
                    : 'border-forest/10 bg-cream/65 text-forest-dark hover:border-forest/30 hover:bg-sand/70 dark:border-white/10 dark:bg-[#101C15]/80 dark:text-cream dark:hover:border-white/25 dark:hover:bg-white/10'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
                    isSelected
                      ? 'text-cream/85 dark:text-forest-dark/80'
                      : 'text-sage dark:text-leaf'
                  }`}
                >
                  {day.weekdayShort}
                </span>
                {day.isToday ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      isSelected
                        ? 'bg-lime text-forest-dark dark:bg-forest-dark dark:text-lime'
                        : 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                    }`}
                  >
                    Today
                  </span>
                ) : null}
              </div>

              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-serif text-2xl leading-none">{day.dayNumber}</span>
                <span
                  className={`text-xs ${
                    isSelected
                      ? 'text-cream/75 dark:text-forest-dark/75'
                      : 'text-forest-dark/55 dark:text-cream/55'
                  }`}
                >
                  {day.monthShort}
                </span>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                <span
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    mealCount > 0
                      ? isSelected
                        ? 'bg-lime dark:bg-forest-dark'
                        : 'bg-forest dark:bg-lime'
                      : isSelected
                        ? 'bg-cream/35 dark:bg-forest-dark/35'
                        : 'bg-forest/20 dark:bg-white/20'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[11px] font-medium ${
                    isSelected
                      ? 'text-cream/90 dark:text-forest-dark/85'
                      : 'text-forest-dark/65 dark:text-cream/65'
                  }`}
                >
                  {mealCount === 0
                    ? 'Open'
                    : `${mealCount} ${mealCount === 1 ? 'meal' : 'meals'}`}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
