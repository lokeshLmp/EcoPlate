import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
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

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-cream/90 backdrop-blur-md dark:border-white/10 dark:bg-[#101C15]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 rounded-lg py-1 pr-2 transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-lime shadow-xs dark:bg-forest-mid">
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
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                    : 'text-forest-dark/75 hover:bg-sand hover:text-forest-dark dark:text-cream/80 dark:hover:bg-white/10 dark:hover:text-cream'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-forest/15 bg-white text-forest-dark transition hover:bg-sand dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4 text-lime" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-forest" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-forest/15 bg-white text-forest-dark transition hover:bg-sand lg:hidden dark:border-white/15 dark:bg-[#17291F] dark:text-cream dark:hover:bg-white/10"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="border-t border-forest/10 bg-cream px-4 py-3 lg:hidden dark:border-white/10 dark:bg-[#101C15]"
        >
          <div className="grid gap-1">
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
        </nav>
      ) : null}
    </header>
  );
};