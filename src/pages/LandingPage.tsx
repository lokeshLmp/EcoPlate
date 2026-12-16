import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  ChefHat,
  Clock,
  Leaf,
  Package,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import { useAppData } from '@/hooks/useAppData';

const CAPABILITIES = [
  {
    icon: Package,
    title: 'Smart Pantry & Expiry Tracking',
    description:
      'Log ingredients with quantities, units, purchase dates, and automatic Fresh, Use Soon, Expiring Today, and Expired status calculation.',
    to: '/pantry',
    cta: 'Open Pantry',
  },
  {
    icon: ChefHat,
    title: 'Ingredient-First Recipe Matching',
    description:
      'Discover curated recipes ranked by what is already in your kitchen, with priority given to ingredients nearing expiry and safe culinary substitutions.',
    to: '/recipes',
    cta: 'Browse Recipes',
  },
  {
    icon: CalendarDays,
    title: 'Weekly Meal Planner & Smart List',
    description:
      'Plan breakfast, lunch, and dinner across weeks and generate shopping lists that subtract ingredients you already have in stock.',
    to: '/planner',
    cta: 'Plan Your Week',
  },
  {
    icon: BarChart3,
    title: 'Transparent Impact & Waste Log',
    description:
      'Track food saved vs. discarded, calculate normalized mass and estimated CO2e impact, and review weekly progress without fabricated metrics.',
    to: '/dashboard',
    cta: 'View Impact',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Inventory What You Have',
    detail:
      'Add groceries with quantities and expiry dates. EcoPlate flags items approaching expiry so nothing disappears at the back of the shelf.',
  },
  {
    step: '02',
    title: 'Match & Substitute Smartly',
    detail:
      'Find meals that use your soon-to-expire ingredients first, and check curated culinary substitutions before making an extra store trip.',
  },
  {
    step: '03',
    title: 'Plan & Measure Progress',
    detail:
      'Schedule your week, build a pantry-aware shopping list, and log rescued food to see real reductions in household waste.',
  },
];

const LandingPage: React.FC = () => {
  const { pantry, mealPlans, shoppingList, loadSampleData, preferences } = useAppData();

  return (
    <div className="pb-8">
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20 lg:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-sprout/80 px-3.5 py-1.5 text-xs font-semibold text-forest-dark dark:border-lime/25 dark:bg-forest/50 dark:text-lime">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              Local-First Household Sustainability Platform
            </div>

            <h1 className="mt-5 font-serif text-4xl leading-[1.1] tracking-tight text-forest-dark sm:text-5xl lg:text-6xl dark:text-cream">
              Turn what is in your kitchen into meals before it goes to waste.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-forest-dark/75 sm:text-lg dark:text-cream/80">
              EcoPlate connects pantry expiry tracking, deterministic recipe matching, ingredient
              substitutions, weekly meal planning, and transparent waste impact tracking in one
              private, offline-ready web app.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/pantry"
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream shadow-sm transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark dark:hover:bg-lime/90"
              >
                Start With Your Pantry
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/recipes"
                className="inline-flex items-center gap-2 rounded-xl border border-forest/20 bg-white px-5 py-3 text-sm font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
              >
                Explore Recipes
              </Link>
              {pantry.length === 0 && !preferences.sampleDataLoaded ? (
                <button
                  type="button"
                  onClick={() => void loadSampleData()}
                  className="inline-flex items-center gap-2 rounded-xl border border-dashed border-forest/30 px-4 py-3 text-sm font-medium text-forest transition hover:bg-sprout/60 dark:border-lime/30 dark:text-lime dark:hover:bg-forest/40"
                >
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                  Load Sample Kitchen
                </button>
              ) : null}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-forest-dark/65 dark:text-cream/65">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-forest dark:text-lime" aria-hidden="true" />
                Stored locally via IndexedDB — no account required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-forest dark:text-lime" aria-hidden="true" />
                Live calendar expiry intelligence
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#16271D]">
              <div className="flex items-center justify-between border-b border-forest/10 pb-4 dark:border-white/10">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sage dark:text-leaf">
                    Live Workspace Snapshot
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl text-forest-dark dark:text-cream">
                    Your Local Kitchen Status
                  </h2>
                </div>
                <span className="rounded-full bg-sprout px-2.5 py-1 text-xs font-semibold text-forest-dark dark:bg-forest dark:text-lime">
                  Ready
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-cream p-3.5 dark:bg-[#101C15]">
                  <p className="text-xs text-forest-dark/65 dark:text-cream/65">Pantry Items</p>
                  <p className="mt-1 font-serif text-2xl text-forest-dark dark:text-cream">
                    {pantry.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-cream p-3.5 dark:bg-[#101C15]">
                  <p className="text-xs text-forest-dark/65 dark:text-cream/65">Planned Meals</p>
                  <p className="mt-1 font-serif text-2xl text-forest-dark dark:text-cream">
                    {mealPlans.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-cream p-3.5 dark:bg-[#101C15]">
                  <p className="text-xs text-forest-dark/65 dark:text-cream/65">Shopping List</p>
                  <p className="mt-1 font-serif text-2xl text-forest-dark dark:text-cream">
                    {shoppingList.filter((i) => !i.purchased).length}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-forest/10 bg-sand/50 p-4 dark:border-white/10 dark:bg-[#101C15]/70">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest dark:text-lime">
                  Why Household Planning Matters
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-forest-dark/80 dark:text-cream/80">
                  Household food waste often stems from forgotten perishables and uncoordinated
                  shopping trips. Tracking expiry dates and cooking what you already own closes that
                  loop.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  to="/seasonal"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sand px-3 py-2 text-xs font-semibold text-forest-dark transition hover:bg-earth/60 dark:bg-white/10 dark:text-cream dark:hover:bg-white/15"
                >
                  Seasonal Produce Guide
                </Link>
                <Link
                  to="/system"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sand px-3 py-2 text-xs font-semibold text-forest-dark transition hover:bg-earth/60 dark:bg-white/10 dark:text-cream dark:hover:bg-white/15"
                >
                  Data Backup &amp; Methodology
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-forest/10 bg-sand/50 py-16 dark:border-white/10 dark:bg-[#132219]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-forest dark:text-lime">
              How EcoPlate Works
            </p>
            <h2 className="mt-2 font-serif text-3xl text-forest-dark dark:text-cream">
              Three practical habits that cut kitchen waste
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-forest/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#17291F]"
              >
                <span className="font-mono text-sm font-bold text-forest dark:text-lime">
                  {item.step}
                </span>
                <h3 className="mt-3 font-serif text-xl text-forest-dark dark:text-cream">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-forest-dark/75 dark:text-cream/75">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-forest dark:text-lime">
            Platform Capabilities
          </p>
          <h2 className="mt-2 font-serif text-3xl text-forest-dark dark:text-cream">
            Built for everyday cooking, not decorative dashboards
          </h2>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="flex flex-col justify-between rounded-2xl border border-forest/10 bg-white p-6 shadow-xs transition hover:border-forest/30 dark:border-white/10 dark:bg-[#16271D] dark:hover:border-lime/30"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sprout text-forest dark:bg-forest/50 dark:text-lime">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl text-forest-dark dark:text-cream">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-forest-dark/75 dark:text-cream/75">
                    {cap.description}
                  </p>
                </div>

                <div className="mt-6">
                  <Link
                    to={cap.to}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition hover:text-forest-mid dark:text-lime dark:hover:underline"
                  >
                    {cap.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default LandingPage;