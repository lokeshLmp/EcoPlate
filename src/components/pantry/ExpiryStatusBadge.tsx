import React from 'react';
import { AlertCircle, CheckCircle2, Clock, Flame } from 'lucide-react';
import { ExpiryStatus } from '@/types';
import { Badge, BadgeVariant } from '@/components/common/Badge';

const STATUS_CONFIG: Record<
  ExpiryStatus,
  { variant: BadgeVariant; icon: React.ComponentType<{ className?: string }> }
> = {
  Fresh: { variant: 'fresh', icon: CheckCircle2 },
  'Use Soon': { variant: 'soon', icon: Clock },
  'Expiring Today': { variant: 'today', icon: Flame },
  Expired: { variant: 'expired', icon: AlertCircle },
};

export const ExpiryStatusBadge: React.FC<{ status: ExpiryStatus }> = ({ status }) => {
  const { variant, icon: Icon } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
};