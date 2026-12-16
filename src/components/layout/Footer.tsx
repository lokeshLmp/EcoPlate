import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer className="mt-16 border-t border-forest/10 bg-sand/70 py-12 dark:border-white/10 dark:bg-[#0C1610]">
    <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3">
      <div>
        <Link to="/" className="inline-flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest text-lime">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-serif text-xl text-forest-dark dark:text-cream">EcoPlate</span>
        </Link>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-forest-dark/70 dark:text-cream/70">
          Local-first sustainable kitchen planning. Track pantry expiry, match recipes, and reduce
          household food waste directly in your browser.
        </p>
        <p className="mt-3 text-xs text-forest-dark/60 dark:text-cream/60">
          Browser data stays on this device and does not automatically sync across devices.
        </p>
      </div>

      <div>
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-forest dark:text-lime">
          Workspace
        </h3>
        <ul className="mt-3 space-y-2 text-sm">
          <li>
            <Link to="/pantry" className="text-forest-dark/80 hover:text-forest dark:text-cream/80 dark:hover:text-lime">
              Smart Pantry &amp; Expiry
            </Link>
          </li>
          <li>
            <Link to="/recipes" className="text-forest-dark/80 hover:text-forest dark:text-cream/80 dark:hover:text-lime">
              Recipes &amp; Substitutions
            </Link>
          </li>
          <li>
            <Link to="/planner" className="text-forest-dark/80 hover:text-forest dark:text-cream/80 dark:hover:text-lime">
              Weekly Meal Planner &amp; Shopping List
            </Link>
          </li>
        </ul>
      </div>

      <div>
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-forest dark:text-lime">
          Sustainability &amp; Data
        </h3>
        <ul className="mt-3 space-y-2 text-sm">
          <li>
            <Link to="/dashboard" className="text-forest-dark/80 hover:text-forest dark:text-cream/80 dark:hover:text-lime">
              Impact Dashboard &amp; Waste Calculator
            </Link>
          </li>
          <li>
            <Link to="/seasonal" className="text-forest-dark/80 hover:text-forest dark:text-cream/80 dark:hover:text-lime">
              Seasonal Food Guide
            </Link>
          </li>
          <li>
            <Link to="/system" className="text-forest-dark/80 hover:text-forest dark:text-cream/80 dark:hover:text-lime">
              Methodology, Backups &amp; Privacy
            </Link>
          </li>
          <li>
            <a
              href="https://github.com/lokeshLmp/EcoPlate"
              target="_blank"
              rel="noopener noreferrer"
              className="text-forest-dark/80 hover:text-forest dark:text-cream/80 dark:hover:text-lime"
            >
              GitHub Repository
            </a>
          </li>
        </ul>
      </div>
    </div>
  </footer>
);