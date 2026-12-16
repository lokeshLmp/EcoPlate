import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-forest/20 bg-white/70 px-6 py-12 text-center dark:border-white/15 dark:bg-[#16271D]/70">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sprout text-forest dark:bg-forest/50 dark:text-lime">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </div>
    <h3 className="font-serif text-xl text-forest-dark dark:text-cream">{title}</h3>
    <p className="mt-2 max-w-md text-sm leading-relaxed text-forest-dark/70 dark:text-cream/70">
      {description}
    </p>
    {action ? <div className="mt-6">{action}</div> : null}
  </div>
);