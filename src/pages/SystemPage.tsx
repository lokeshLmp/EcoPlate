import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

const SystemPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <PageHeader eyebrow="Storage & Transparency" title="Data & Methodology" description="Export, import, reset, and environmental methodology." />
  </div>
);

export default SystemPage;