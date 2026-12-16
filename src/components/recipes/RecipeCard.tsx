import React from 'react';
import { Clock, Flame, Users } from 'lucide-react';
import { RecipeMatchResult } from '@/types';
import { Badge } from '@/components/common/Badge';

interface RecipeCardProps {
  match: RecipeMatchResult;
  onSelect: (match: RecipeMatchResult) => void;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ match, onSelect }) => {
  const {
    recipe,
    matchPercentage,
    missingIngredients,
    partialIngredients,
    expiringMatchedCount,
    canMakeNow,
  } = match;
  const totalTime = recipe.prepMinutes + recipe.cookMinutes;

  return (
    <article
      className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-[#17291F] ${
        canMakeNow
          ? 'border-emerald-300/80 hover:border-emerald-500 dark:border-emerald-700/60 dark:hover:border-lime/50'
          : 'border-forest/15 hover:border-forest/35 dark:border-white/10 dark:hover:border-lime/35'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={canMakeNow ? 'fresh' : matchPercentage >= 60 ? 'accent' : 'neutral'}>
            {matchPercentage}% Pantry Match
          </Badge>
          {expiringMatchedCount > 0 ? (
            <Badge variant="today">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Uses {expiringMatchedCount} expiring
            </Badge>
          ) : null}
        </div>

        <h3 className="mt-3 font-serif text-xl text-forest-dark transition-colors group-hover:text-forest dark:text-cream dark:group-hover:text-lime">
          {recipe.title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-forest-dark/75 dark:text-cream/75">
          {recipe.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-forest-dark/70 dark:text-cream/70">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {totalTime} min
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {recipe.servings} servings
          </span>
          <span className="font-medium">{recipe.difficulty}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {recipe.dietaryTags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-sand px-2 py-0.5 text-[11px] font-medium text-forest-dark/80 dark:bg-white/10 dark:text-cream/80"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-forest/10 pt-4 dark:border-white/10">
        {canMakeNow ? (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            All required ingredients are covered in your pantry.
          </p>
        ) : (
          <div className="space-y-1 text-xs text-forest-dark/70 dark:text-cream/70">
            {partialIngredients.length > 0 ? (
              <p>
                Partial stock ({partialIngredients.length}):{' '}
                <span className="font-medium text-amber-800 dark:text-amber-300">
                  {partialIngredients.map((p) => p.name).join(', ')}
                </span>
              </p>
            ) : null}
            {missingIngredients.length > 0 ? (
              <p>
                Missing ({missingIngredients.length}):{' '}
                <span className="font-medium text-forest-dark dark:text-cream">
                  {missingIngredients.map((m) => m.name).join(', ')}
                </span>
              </p>
            ) : null}
          </div>
        )}

        <button
          type="button"
          onClick={() => onSelect(match)}
          className="mt-3 w-full rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream transition-all duration-150 hover:bg-forest-mid active:scale-[0.98] dark:bg-lime dark:text-forest-dark"
        >
          View Recipe &amp; Substitutes
        </button>
      </div>
    </article>
  );
};