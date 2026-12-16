import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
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
import { RevealSection, StaggerGrid, StaggerItem } from '@/components/common/MotionPrimitives';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
  const heroRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const cardParallaxY = useTransform(scrollYProgress, [0, 1], [0, -22]);

  return (
    <div className="pb-8">
      <section
        ref={heroRef}
        className="relative overflow-hidden"
      >
        {/* Subtle ambient lighting and gentle floating botanical motes */}
        <div
          aria-hidden="true"
          className="eco-hero-ambient eco-ambient-pulse pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mx-auto max-w-7xl overflow-hidden"
        >
          <span className="eco-mote absolute top-14 right-[14%] h-2.5 w-2.5 rounded-full bg-forest/20 dark:bg-lime/25" />
          <span className="eco-mote eco-mote-delay-1 absolute top-44 right-[6%] h-2 w-2 rounded-full bg-lime/40 dark:bg-leaf/25" />
          <span className="eco-mote eco-mote-delay-2 absolute bottom-20 left-[44%] h-2 w-2 rounded-full bg-sage/30 dark:bg-lime/20" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20 lg:pb-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: EASE_OUT_EXPO }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-sprout/80 px-3.5 py-1.5 text-xs font-semibold text-forest-dark shadow-2xs dark:border-lime/25 dark:bg-forest/50 dark:text-lime">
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
                  className="group inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest-mid hover:shadow-md active:scale-[0.98] dark:bg-lime dark:text-forest-dark dark:hover:bg-lime/90"
                >
                  Start With Your Pantry
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  to="/recipes"
                  className="inline-flex items-center gap-2 rounded-xl border border-forest/20 bg-white px-5 py-3 text-sm font-semibold text-forest-dark transition-all duration-200 hover:-translate-y-0.5 hover:bg-sand hover:shadow-xs active:scale-[0.98] dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
                >
                  Explore Recipes
                </Link>
                {pantry.length === 0 && !preferences.sampleDataLoaded ? (
                  <button
                    type="button"
                    onClick={() => void loadSampleData()}
                    className="inline-flex items-center gap-2 rounded-xl border border-dashed border-forest/30 px-4 py-3 text-sm font-medium text-forest transition-all duration-200 hover:bg-sprout/60 active:scale-[0.98] dark:border-lime/30 dark:text-lime dark:hover:bg-forest/40"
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
            </motion.div>

            <motion.div
              style={prefersReduced ? undefined : { y: cardParallaxY }}
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl border border-forest/15 bg-white/90 p-6 shadow-md backdrop-blur-sm transition-colors duration-300 dark:border-white/10 dark:bg-[#16271D]/90">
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
                  <div className="rounded-2xl bg-cream p-3.5 transition-colors hover:bg-sand/60 dark:bg-[#101C15] dark:hover:bg-[#14251B]">
                    <p className="text-xs text-forest-dark/65 dark:text-cream/65">Pantry Items</p>
                    <p className="mt-1 font-serif text-2xl text-forest-dark dark:text-cream">
                      {pantry.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-cream p-3.5 transition-colors hover:bg-sand/60 dark:bg-[#101C15] dark:hover:bg-[#14251B]">
                    <p className="text-xs text-forest-dark/65 dark:text-cream/65">Planned Meals</p>
                    <p className="mt-1 font-serif text-2xl text-forest-dark dark:text-cream">
                      {mealPlans.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-cream p-3.5 transition-colors hover:bg-sand/60 dark:bg-[#101C15] dark:hover:bg-[#14251B]">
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
                    shopping trips. Tracking expiry dates and cooking what you already own closes
                    that loop.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    to="/seasonal"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sand px-3 py-2 text-xs font-semibold text-forest-dark transition hover:bg-earth/60 active:scale-[0.98] dark:bg-white/10 dark:text-cream dark:hover:bg-white/15"
                  >
                    Seasonal Produce Guide
                  </Link>
                  <Link
                    to="/system"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sand px-3 py-2 text-xs font-semibold text-forest-dark transition hover:bg-earth/60 active:scale-[0.98] dark:bg-white/10 dark:text-cream dark:hover:bg-white/15"
                  >
                    Data Backup &amp; Methodology
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="border-y border-forest/10 bg-sand/50 py-16 transition-colors duration-300 dark:border-white/10 dark:bg-[#132219]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RevealSection className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-forest dark:text-lime">
              How EcoPlate Works
            </p>
            <h2 className="mt-2 font-serif text-3xl text-forest-dark dark:text-cream">
              Three practical habits that cut kitchen waste
            </h2>
          </RevealSection>

          <StaggerGrid className="mt-10 grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <StaggerItem key={item.step}>
                <div className="h-full rounded-2xl border border-forest/10 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-md dark:border-white/10 dark:bg-[#17291F] dark:hover:border-lime/25">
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
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <RevealSection className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-forest dark:text-lime">
            Platform Capabilities
          </p>
          <h2 className="mt-2 font-serif text-3xl text-forest-dark dark:text-cream">
            Built for everyday cooking, not decorative dashboards
          </h2>
        </RevealSection>

        <StaggerGrid className="mt-10 grid gap-6 sm:grid-cols-2">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <StaggerItem key={cap.title}>
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-forest/10 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-md dark:border-white/10 dark:bg-[#16271D] dark:hover:border-lime/30">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sprout text-forest transition-transform duration-200 group-hover:scale-105 dark:bg-forest/50 dark:text-lime">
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
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>
    </div>
  );
};

export default LandingPage;