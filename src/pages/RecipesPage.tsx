import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChefHat, Search } from 'lucide-react';
import { MEAL_SLOTS } from '@/constants';
import { CURATED_RECIPES } from '@/data/recipes';
import { useAppData } from '@/hooks/useAppData';
import { enrichPantryWithExpiry } from '@/services/inventory/expiryService';
import { matchRecipesToPantry } from '@/services/recipes/recipeMatcher';
import { MealSlot, RecipeDifficulty, RecipeMatchResult } from '@/types';
import { normalizeIngredientName } from '@/utils/validation';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { RecipeCard } from '@/components/recipes/RecipeCard';
import { RecipeDetailModal } from '@/components/recipes/RecipeDetailModal';
import { SubstitutionExplorer } from '@/components/recipes/SubstitutionExplorer';

type ReadinessFilter = 'ALL' | 'READY' | 'HIGH' | 'EXPIRING';

const RecipesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialIngredient = searchParams.get('ingredient') ?? '';

  const {
    loading,
    pantry,
    shoppingList,
    preferences,
    addShoppingItems,
    upsertMealPlan,
  } = useAppData();

  const [activeTab, setActiveTab] = useState<'recipes' | 'substitutions'>('recipes');
  const [searchQuery, setSearchQuery] = useState(initialIngredient);
  const [mealFilter, setMealFilter] = useState<MealSlot | 'ALL'>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<RecipeDifficulty | 'ALL'>('ALL');
  const [dietaryFilter, setDietaryFilter] = useState<string>('ALL');
  const [readinessFilter, setReadinessFilter] = useState<ReadinessFilter>('ALL');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  const enrichedPantry = useMemo(
    () => enrichPantryWithExpiry(pantry, preferences.useSoonDaysThreshold),
    [pantry, preferences.useSoonDaysThreshold]
  );

  const allMatches = useMemo(
    () => matchRecipesToPantry(CURATED_RECIPES, enrichedPantry),
    [enrichedPantry]
  );

  const selectedMatch = useMemo(
    () => allMatches.find((m) => m.recipe.id === selectedMatchId) ?? null,
    [allMatches, selectedMatchId]
  );

  const dietaryOptions = useMemo(() => {
    const tags = new Set<string>();
    for (const recipe of CURATED_RECIPES) {
      recipe.dietaryTags.forEach((t) => tags.add(t));
    }
    return Array.from(tags).sort();
  }, []);

  const filteredMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allMatches.filter((m) => {
      if (mealFilter !== 'ALL' && !m.recipe.mealTypes.includes(mealFilter)) return false;
      if (difficultyFilter !== 'ALL' && m.recipe.difficulty !== difficultyFilter) return false;
      if (dietaryFilter !== 'ALL' && !m.recipe.dietaryTags.includes(dietaryFilter)) return false;
      if (readinessFilter === 'READY' && !m.canMakeNow) return false;
      if (readinessFilter === 'HIGH' && m.matchPercentage < 60) return false;
      if (readinessFilter === 'EXPIRING' && m.expiringMatchedCount === 0) return false;

      if (query) {
        const inTitle = m.recipe.title.toLowerCase().includes(query);
        const inDesc = m.recipe.description.toLowerCase().includes(query);
        const inIng = m.recipe.ingredients.some(
          (i) =>
            i.name.toLowerCase().includes(query) ||
            i.normalizedKey.toLowerCase().includes(query) ||
            (i.aliases ?? []).some((a) => a.toLowerCase().includes(query))
        );
        if (!inTitle && !inDesc && !inIng) return false;
      }
      return true;
    });
  }, [allMatches, searchQuery, mealFilter, difficultyFilter, dietaryFilter, readinessFilter]);

  const handleAddMissingToShopping = async (match: RecipeMatchResult): Promise<number> => {
    const existingKeys = new Set(
      shoppingList.filter((s) => !s.purchased).map((s) => normalizeIngredientName(s.name))
    );
    const toAdd = match.ingredientStatuses
      .filter(
        (status) =>
          !status.ingredient.optional &&
          (status.availability === 'missing' || status.availability === 'partial') &&
          status.missingQuantity > 0 &&
          !existingKeys.has(normalizeIngredientName(status.ingredient.name))
      )
      .map((status) => ({
        name: status.ingredient.name,
        quantity: status.missingQuantity,
        unit: status.ingredient.unit,
        category: status.ingredient.category,
        purchased: false,
        source: 'recipe' as const,
        note:
          status.availability === 'partial'
            ? `Remaining needed for ${match.recipe.title}`
            : `For ${match.recipe.title}`,
      }));

    if (toAdd.length > 0) {
      await addShoppingItems(toAdd);
    }
    return toAdd.length;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Recipe Intelligence & Substitutions"
        title="Cook With What You Have"
        description="Recipes are ranked deterministically by your available pantry stock and quantity coverage, prioritizing ingredients that expire soonest."
        actions={
          <div className="inline-flex rounded-xl border border-forest/15 bg-white p-1 dark:border-white/10 dark:bg-[#17291F]">
            <button
              type="button"
              onClick={() => setActiveTab('recipes')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'recipes'
                  ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                  : 'text-forest-dark/75 hover:bg-sand dark:text-cream/75 dark:hover:bg-white/10'
              }`}
            >
              Curated Recipes ({CURATED_RECIPES.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('substitutions')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'substitutions'
                  ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                  : 'text-forest-dark/75 hover:bg-sand dark:text-cream/75 dark:hover:bg-white/10'
              }`}
            >
              Ingredient Substitutions
            </button>
          </div>
        }
      />

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading recipes">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
          ))}
        </div>
      ) : activeTab === 'substitutions' ? (
        <SubstitutionExplorer pantryItems={enrichedPantry} />
      ) : (
        <>
          <div className="mb-6 grid gap-3 rounded-2xl border border-forest/15 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6 dark:border-white/10 dark:bg-[#17291F]">
            <div className="relative lg:col-span-2">
              <label htmlFor="recipe-search" className="sr-only">
                Search recipes or ingredients
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-forest-dark/45 dark:text-cream/45"
                aria-hidden="true"
              />
              <input
                id="recipe-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or ingredient (e.g. spinach)..."
                className="w-full rounded-xl border border-forest/20 bg-cream/60 py-2.5 pr-3.5 pl-10 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
              />
            </div>

            <select
              aria-label="Filter by meal type"
              value={mealFilter}
              onChange={(e) => setMealFilter(e.target.value as MealSlot | 'ALL')}
              className="rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              <option value="ALL">All Meals</option>
              {MEAL_SLOTS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by dietary tag"
              value={dietaryFilter}
              onChange={(e) => setDietaryFilter(e.target.value)}
              className="rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              <option value="ALL">All Dietary Tags</option>
              {dietaryOptions.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as RecipeDifficulty | 'ALL')}
              className="rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              <option value="ALL">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              aria-label="Filter by pantry readiness"
              value={readinessFilter}
              onChange={(e) => setReadinessFilter(e.target.value as ReadinessFilter)}
              className="rounded-xl border border-forest/20 bg-cream/60 px-3 py-2.5 text-sm text-forest-dark dark:border-white/15 dark:bg-[#101C15] dark:text-cream"
            >
              <option value="ALL">All Pantry Matches</option>
              <option value="READY">Ready Now (100%)</option>
              <option value="HIGH">High Match (60%+)</option>
              <option value="EXPIRING">Uses Expiring Items</option>
            </select>
          </div>

          {filteredMatches.length === 0 ? (
            <EmptyState
              icon={ChefHat}
              title="No recipes match your current filters"
              description="Try clearing your search filter or lowering the pantry readiness requirement to explore more ideas."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setMealFilter('ALL');
                    setDifficultyFilter('ALL');
                    setDietaryFilter('ALL');
                    setReadinessFilter('ALL');
                  }}
                  className="rounded-xl border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
                >
                  Reset Recipe Filters
                </button>
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredMatches.map((match) => (
                <RecipeCard
                  key={match.recipe.id}
                  match={match}
                  onSelect={(m) => setSelectedMatchId(m.recipe.id)}
                />
              ))}
            </div>
          )}

          <RecipeDetailModal
            match={selectedMatch}
            pantryItems={enrichedPantry}
            onClose={() => setSelectedMatchId(null)}
            onAddMissingToShopping={handleAddMissingToShopping}
            onScheduleRecipe={upsertMealPlan}
          />
        </>
      )}
    </div>
  );
};

export default RecipesPage;