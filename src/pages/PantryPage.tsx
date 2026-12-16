import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';

const PantryPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <PageHeader eyebrow="Inventory & Expiry" title="Smart Pantry" description="Smart Pantry management." />
  </div>
);

export default PantryPage;