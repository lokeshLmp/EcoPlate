import React from 'react';
import { ExpiryStatus } from '@/types';
import { ExpirySummary } from '@/services/inventory/expiryService';

interface ExpirySummaryBarProps {
  summary: ExpirySummary;
  activeFilter: ExpiryStatus | 'ALL';
  onSelectFilter: (filter: ExpiryStatus | 'ALL') => void;
}

export const ExpirySummaryBar: React.FC<ExpirySummaryBarProps> = ({
  summary,
  activeFilter,
  onSelectFilter,
}) => {
  const cards: Array<{
    key: ExpiryStatus | 'ALL';
    label: string;
    count: number;
    tone: string;
  }> = [
    {
      key: 'ALL',
      label: 'All Items',
      count: summary.total,
      tone: 'border-forest/15 bg-white text-forest-dark dark:border-white/10 dark:bg-[#17291F] dark:text-cream',
    },
    {
      key: 'Expiring Today',
      label: 'Expiring Today',
      count: summary.expiringToday,
      tone: 'border-orange-200 bg-orange-50/70 text-orange-900 dark:border-orange-800/70 dark:bg-orange-950/40 dark:text-orange-200',
    },
    {
      key: 'Use Soon',
      label: 'Use Soon',
      count: summary.useSoon,
      tone: 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200',
    },
    {
      key: 'Expired',
      label: 'Expired',
      count: summary.expired,
      tone: 'border-red-200 bg-red-50/70 text-red-900 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-200',
    },
    {
      key: 'Fresh',
      label: 'Fresh',
      count: summary.fresh,
      tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200',
    },
  ];

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const isActive = activeFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectFilter(card.key)}
            aria-pressed={isActive}
            className={`rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${card.tone} ${
              isActive
                ? 'ring-2 ring-forest ring-offset-2 ring-offset-cream dark:ring-lime dark:ring-offset-[#101C15]'
                : ''
            }`}
          >
            <p className="text-xs font-medium opacity-80">{card.label}</p>
            <p className="mt-1 font-serif text-2xl">{card.count}</p>
          </button>
        );
      })}
    </div>
  );
};