import React from 'react';
import { Calendar, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { formatWeekRangeLabel, getRelativeWeekLabel } from '@/utils/date';
import { Badge } from '@/components/common/Badge';

interface WeekNavigationHeaderProps {
  weekStartDate: string;
  plannedMealsCount: number;
  isCurrentWeek: boolean;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onJumpToToday: () => void;
  onGenerateShopping: () => void;
}

export const WeekNavigationHeader: React.FC<WeekNavigationHeaderProps> = ({
  weekStartDate,
  plannedMealsCount,
  isCurrentWeek,
  onPrevWeek,
  onNextWeek,
  onJumpToToday,
  onGenerateShopping,
}) => {
  const relativeLabel = getRelativeWeekLabel(weekStartDate);
  const rangeLabel = formatWeekRangeLabel(weekStartDate);

  return (
    <div className="rounded-2xl border border-forest/15 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#17291F]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous week"
              onClick={onPrevWeek}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-forest/15 text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next week"
              onClick={onNextWeek}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-forest/15 text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sage dark:text-leaf">
                {relativeLabel}
              </span>
              <Badge variant={plannedMealsCount > 0 ? 'fresh' : 'neutral'}>
                {plannedMealsCount} {plannedMealsCount === 1 ? 'meal' : 'meals'} this week
              </Badge>
            </div>
            <h2 className="mt-0.5 font-serif text-xl text-forest-dark sm:text-2xl dark:text-cream">
              {rangeLabel}
            </h2>
          </div>

          <button
            type="button"
            onClick={onJumpToToday}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              isCurrentWeek
                ? 'border-forest/20 bg-sprout/70 text-forest-dark hover:bg-sprout dark:border-lime/30 dark:bg-forest/50 dark:text-lime'
                : 'border-forest/20 bg-cream/70 text-forest-dark hover:bg-sand dark:border-white/15 dark:bg-[#101C15] dark:text-cream dark:hover:bg-white/10'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Today
          </button>
        </div>

        <button
          type="button"
          onClick={onGenerateShopping}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream shadow-xs transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark dark:hover:bg-lime/90"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Generate Shopping List
        </button>
      </div>
    </div>
  );
};
