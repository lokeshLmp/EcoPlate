import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, Info, Plus, Search, Sprout } from 'lucide-react';
import { SEASONS } from '@/constants';
import { SEASONAL_GUIDE_METADATA, SEASONAL_INGREDIENTS } from '@/data/seasonal';
import { useAppData } from '@/hooks/useAppData';
import { SeasonName, SeasonalIngredient } from '@/types';
import { addDaysToDateString, toLocalDateString } from '@/utils/date';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';

function detectCurrentCalendarSeason(): SeasonName {
  const month = new Date().getMonth() + 1; // 1..12
  if (month >= 3 && month <= 5) return 'Spring';
  if (month >= 6 && month <= 8) return 'Summer';
  if (month >= 9 && month <= 11) return 'Autumn';
  return 'Winter';
}

const SeasonalPage: React.FC = () => {
  const { addPantryItem } = useAppData();
  const [selectedSeason, setSelectedSeason] = useState<SeasonName | 'ALL'>(() =>
    detectCurrentCalendarSeason()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SEASONAL_INGREDIENTS.filter((item) => {
      if (selectedSeason !== 'ALL' && !item.seasons.includes(selectedSeason)) return false;
      if (
        query &&
        !item.name.toLowerCase().includes(query) &&
        !item.culinaryUses.some((u) => u.toLowerCase().includes(query))
      ) {
        return false;
      }
      return true;
    });
  }, [selectedSeason, searchQuery]);

  const handleQuickAddToPantry = async (item: SeasonalIngredient) => {
    const today = toLocalDateString();
    await addPantryItem({
      name: item.name,
      quantity: 1,
      unit: 'pcs',
      category: item.category,
      purchaseDate: today,
      expiryDate: addDaysToDateString(today, item.typicalShelfLifeDays),
      notes: item.storageTip,
    });
    setAddedNotice(
      `Added ${item.name} to your pantry with an estimated ${item.typicalShelfLifeDays}-day shelf life.`
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow={`Seasonal Food Guide • ${SEASONAL_GUIDE_METADATA.regionScope}`}
        title="Seasonal Produce & Storage Tips"
        description="Explore seasonal produce windows alongside practical storage practices that extend freshness and reduce spoilage."
      />

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-forest/15 bg-sand/60 p-4 text-xs leading-relaxed text-forest-dark/80 dark:border-white/10 dark:bg-[#14231A] dark:text-cream/80">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest dark:text-lime" aria-hidden="true" />
        <p>{SEASONAL_GUIDE_METADATA.disclaimer}</p>
      </div>

      {addedNotice ? (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <span>{addedNotice}</span>
          <button type="button" onClick={() => setAddedNotice(null)} className="underline">
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/15 bg-white p-4 dark:border-white/10 dark:bg-[#17291F]">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by season">
          <button
            type="button"
            onClick={() => setSelectedSeason('ALL')}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              selectedSeason === 'ALL'
                ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                : 'bg-cream text-forest-dark hover:bg-sand dark:bg-[#101C15] dark:text-cream'
            }`}
          >
            All Seasons
          </button>
          {SEASONS.map((season) => (
            <button
              key={season}
              type="button"
              onClick={() => setSelectedSeason(season)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedSeason === season
                  ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                  : 'bg-cream text-forest-dark hover:bg-sand dark:bg-[#101C15] dark:text-cream'
              }`}
            >
              {season}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="seasonal-search" className="sr-only">
            Search seasonal ingredients
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-forest-dark/45 dark:text-cream/45"
            aria-hidden="true"
          />
          <input
            id="seasonal-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search produce or dish..."
            className="w-full rounded-xl border border-forest/20 bg-cream/60 py-2 pr-3.5 pl-10 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="No seasonal ingredients match your filter"
          description="Try selecting All Seasons or clearing your search query."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-forest/15 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#17291F]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-serif text-xl text-forest-dark dark:text-cream">
                    {item.name}
                  </h2>
                  <Badge variant="accent">{item.peakMonths}</Badge>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.seasons.map((s) => (
                    <Badge key={s} variant="neutral">
                      {s}
                    </Badge>
                  ))}
                  <Badge variant="fresh">~{item.typicalShelfLifeDays}d typical</Badge>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-forest-dark/80 dark:text-cream/80">
                  <strong>Storage tip:</strong> {item.storageTip}
                </p>

                <p className="mt-2 text-xs text-forest-dark/70 dark:text-cream/70">
                  <strong>Good in:</strong> {item.culinaryUses.join(', ')}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-forest/10 pt-3 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => void handleQuickAddToPantry(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-1.5 text-xs font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add to Pantry
                </button>
                <Link
                  to={`/recipes?ingredient=${encodeURIComponent(item.name)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-forest/15 px-3 py-1.5 text-xs font-medium text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
                >
                  <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
                  Find Recipes
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default SeasonalPage;