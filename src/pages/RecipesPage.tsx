import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

const RecipesPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <PageHeader eyebrow="Pantry Matching" title="Recipe Discovery" description="Recipe intelligence and substitutions." />
  </div>
);

export default RecipesPage;