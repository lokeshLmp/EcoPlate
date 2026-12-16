import React from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  actions,
}) => (
  <header className="mb-8 flex flex-col gap-4 border-b border-forest/10 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-white/10">
    <div>
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-forest dark:text-lime">
        {eyebrow}
      </p>
      <h1 className="mt-1 font-serif text-3xl tracking-tight text-forest-dark sm:text-4xl dark:text-cream">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-dark/75 dark:text-cream/75">
        {description}
      </p>
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
  </header>
);