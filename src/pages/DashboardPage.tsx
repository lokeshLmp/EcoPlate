import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

const DashboardPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <PageHeader eyebrow="Analytics & Calculator" title="Sustainability Impact" description="Sustainability analytics and waste calculator." />
  </div>
);

export default DashboardPage;