import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

const NotFoundPage: React.FC = () => (
  <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="The EcoPlate route you requested does not exist. Return to your pantry, recipes, or home page."
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-mid dark:bg-lime dark:text-forest-dark"
          >
            Back to Home
          </Link>
          <Link
            to="/pantry"
            className="rounded-xl border border-forest/20 px-5 py-2.5 text-sm font-semibold text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
          >
            Open Pantry
          </Link>
        </div>
      }
    />
  </div>
);

export default NotFoundPage;