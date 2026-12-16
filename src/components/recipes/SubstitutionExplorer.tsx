import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Search } from 'lucide-react';
import { PantryItemWithExpiry } from '@/types';
import { findSubstitutionsForIngredient } from '@/services/recipes/recipeMatcher';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';

export const SubstitutionExplorer: React.FC<{ pantryItems: PantryItemWithExpiry[] }> = ({
  pantryItems,
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo(
    () => findSubstitutionsForIngredient(query, pantryItems),
    [query, pantryItems]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-forest/15 bg-white p-4 dark:border-white/10 dark:bg-[#17291F]">
        <label htmlFor="sub-search" className="sr-only">
          Search ingredient substitutions
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-forest-dark/45 dark:text-cream/45"
            aria-hidden="true"
          />
          <input
            id="sub-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search an ingredient to replace (e.g. spinach, milk, eggs, butter, lemon)..."
            className="w-full rounded-xl border border-forest/20 bg-cream/60 py-2.5 pr-3.5 pl-10 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
          />
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No substitution match found"
          description="Try searching common ingredients like spinach, milk, butter, eggs, yogurt, garlic, lemon, rice, or chickpeas."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-forest/15 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#17291F]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl text-forest-dark dark:text-cream">
                  {entry.ingredient}
                </h3>
                <Badge variant="neutral">{entry.category}</Badge>
              </div>
              <ul className="mt-4 space-y-3">
                {entry.enrichedSubstitutes.map((sub) => (
                  <li
                    key={sub.name}
                    className="rounded-xl bg-cream/70 p-3 text-sm dark:bg-[#101C15]/80"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-forest-dark dark:text-cream">
                        {sub.name}
                      </span>
                      {sub.inPantry ? <Badge variant="fresh">In your pantry</Badge> : null}
                    </div>
                    <p className="mt-1 font-mono text-xs text-forest dark:text-lime">{sub.ratio}</p>
                    <p className="mt-1 text-xs leading-relaxed text-forest-dark/75 dark:text-cream/75">
                      {sub.notes}
                    </p>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};