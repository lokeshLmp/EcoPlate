import React from 'react';
import { Link } from 'react-router-dom';
import { Check, ChefHat, Pencil, Star, Trash2, XCircle } from 'lucide-react';
import { PantryItemWithExpiry, WasteOutcome } from '@/types';
import { formatDisplayDate } from '@/utils/date';
import { formatQuantity } from '@/utils/units';
import { formatDaysRemainingLabel } from '@/services/inventory/expiryService';
import { ExpiryStatusBadge } from '@/components/pantry/ExpiryStatusBadge';
import { Badge } from '@/components/common/Badge';

interface PantryItemCardProps {
  item: PantryItemWithExpiry;
  onEdit: (item: PantryItemWithExpiry) => void;
  onDelete: (item: PantryItemWithExpiry) => void;
  onRecordOutcome: (id: string, outcome: WasteOutcome) => void;
  onTogglePriority: (item: PantryItemWithExpiry) => void;
}

export const PantryItemCard: React.FC<PantryItemCardProps> = ({
  item,
  onEdit,
  onDelete,
  onRecordOutcome,
  onTogglePriority,
}) => (
  <article className="flex flex-col justify-between rounded-2xl border border-forest/15 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-md dark:border-white/10 dark:bg-[#17291F] dark:hover:border-lime/30">
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-serif text-xl text-forest-dark dark:text-cream">
              {item.name}
            </h3>
            <button
              type="button"
              onClick={() => onTogglePriority(item)}
              aria-label={item.isPriority ? `Unpin ${item.name} priority` : `Prioritize ${item.name}`}
              title={item.isPriority ? 'Pinned as priority' : 'Pin to prioritize'}
              className={`rounded-lg p-1 transition-transform duration-150 hover:scale-110 active:scale-95 ${
                item.isPriority
                  ? 'text-amber-500'
                  : 'text-forest-dark/30 hover:text-amber-500 dark:text-cream/30'
              }`}
            >
              <Star className={`h-4 w-4 ${item.isPriority ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1 text-sm font-medium text-forest-dark/75 dark:text-cream/75">
            {formatQuantity(item.quantity, item.unit)}
          </p>
        </div>
        <ExpiryStatusBadge status={item.expiryStatus} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge variant="neutral">{item.category}</Badge>
        <span className="font-mono text-xs text-forest-dark/70 dark:text-cream/70">
          {formatDaysRemainingLabel(item.daysUntilExpiry)}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-cream/70 p-3 text-xs dark:bg-[#101C15]/80">
        <div>
          <dt className="text-forest-dark/60 dark:text-cream/60">Purchased</dt>
          <dd className="mt-0.5 font-medium text-forest-dark dark:text-cream">
            {formatDisplayDate(item.purchaseDate)}
          </dd>
        </div>
        <div>
          <dt className="text-forest-dark/60 dark:text-cream/60">Expires</dt>
          <dd className="mt-0.5 font-medium text-forest-dark dark:text-cream">
            {formatDisplayDate(item.expiryDate)}
          </dd>
        </div>
      </dl>

      {item.notes ? (
        <p className="mt-3 text-xs leading-relaxed text-forest-dark/70 dark:text-cream/70">
          {item.notes}
        </p>
      ) : null}
    </div>

    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-forest/10 pt-3 dark:border-white/10">
      <button
        type="button"
        onClick={() => onRecordOutcome(item.id, 'saved')}
        className="inline-flex items-center gap-1 rounded-lg bg-sprout px-2.5 py-1.5 text-xs font-semibold text-forest-dark transition hover:bg-leaf active:scale-[0.97] dark:bg-forest/60 dark:text-lime dark:hover:bg-forest"
      >
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Used
      </button>

      <button
        type="button"
        onClick={() => onRecordOutcome(item.id, 'discarded')}
        className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100 active:scale-[0.97] dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-900/50"
      >
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Discarded
      </button>

      <Link
        to={`/recipes?ingredient=${encodeURIComponent(item.name)}`}
        className="inline-flex items-center gap-1 rounded-lg border border-forest/15 px-2.5 py-1.5 text-xs font-medium text-forest-dark transition hover:bg-sand active:scale-[0.97] dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
      >
        <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
        Recipes
      </Link>

      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`Edit ${item.name}`}
          className="rounded-lg p-1.5 text-forest-dark/70 transition hover:bg-sand hover:text-forest-dark active:scale-95 dark:text-cream/70 dark:hover:bg-white/10 dark:hover:text-cream"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(item)}
          aria-label={`Delete ${item.name}`}
          className="rounded-lg p-1.5 text-spoil/80 transition hover:bg-red-50 hover:text-spoil active:scale-95 dark:hover:bg-red-950/50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  </article>
);