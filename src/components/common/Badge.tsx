import React from 'react';

export type BadgeVariant = 'neutral' | 'fresh' | 'soon' | 'today' | 'expired' | 'accent';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    'bg-sand text-forest-dark border-earth dark:bg-forest-dark/60 dark:text-cream dark:border-white/10',
  fresh:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
  soon:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
  today:
    'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-800',
  expired:
    'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
  accent:
    'bg-sprout text-forest-dark border-leaf dark:bg-forest/60 dark:text-lime dark:border-lime/30',
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${VARIANT_CLASSES[variant]} ${className}`}
  >
    {children}
  </span>
);