import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

const SeasonalPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <PageHeader eyebrow="Curated Guide" title="Seasonal Food Guide" description="Seasonal ingredient guide." />
  </div>
);

export default SeasonalPage;