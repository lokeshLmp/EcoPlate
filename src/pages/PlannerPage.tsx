import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

const PlannerPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <PageHeader eyebrow="Schedule & Shopping" title="Weekly Meal Planner" description="Weekly meal planning and shopping list." />
  </div>
);

export default PlannerPage;