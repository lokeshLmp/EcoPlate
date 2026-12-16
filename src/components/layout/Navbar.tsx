import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Leaf, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

const NAV_ITEMS = [
  { label: 'Pantry', to: '/pantry' },
  { label: 'Recipes', to: '/recipes' },
  { label: 'Meal Planner', to: '/planner' },
  { label: 'Impact', to: '/dashboard' },
  { label: 'Seasonal', to: '/seasonal' },
  { label: 'Data & Guide', to: '/system' },
] as const;

export const Navbar: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-cream/85 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#101C15]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="group flex items-center gap-2.5 rounded-lg py-1 pr-2 transition hover:opacity-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-lime shadow-xs transition-transform duration-200 group-hover:scale-105 dark:bg-forest-mid">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-xl font-normal tracking-tight text-forest-dark dark:text-cream">
              EcoPlate
            </span>
            <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-sage dark:text-leaf">
              Zero-Waste Kitchen
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`relative rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'text-cream dark:text-forest-dark'
                    : 'text-forest-dark/75 hover:bg-sand/80 hover:text-forest-dark dark:text-cream/80 dark:hover:bg-white/10 dark:hover:text-cream'
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="ecoplate-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-forest shadow-xs dark:bg-lime"
                  />
                ) : null}
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-forest/15 bg-white text-forest-dark transition hover:bg-sand active:scale-95 dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
          >
            <motion.span
              key={resolvedTheme}
              initial={{ opacity: 0, rotate: -20, scale: 0.85 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-center"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4 text-lime" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-forest" aria-hidden="true" />
              )}
            </motion.span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-forest/15 bg-white text-forest-dark transition hover:bg-sand active:scale-95 lg:hidden dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-forest/10 bg-cream px-4 lg:hidden dark:border-white/10 dark:bg-[#101C15]"
          >
            <div className="grid gap-1 py-3">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                        : 'text-forest-dark/80 hover:bg-sand dark:text-cream/85 dark:hover:bg-white/10'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
};