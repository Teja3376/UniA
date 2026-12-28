import { Check, Minus, X, type LucideIcon } from 'lucide-react';

import { StatusChip, type StatusTone } from '@/components/common/StatusChip';
import type { CheckStatus } from '@/modules/runs/types';

const STATUS: Record<CheckStatus, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  pass: { label: 'Passed', icon: Check, tone: 'pass' },
  fail: { label: 'Failed', icon: X, tone: 'fail' },
  skip: { label: 'Skipped', icon: Minus, tone: 'warning' },
};

export function CheckStatusLabel({ status }: { status: CheckStatus }) {
  const { label, icon, tone } = STATUS[status];
  return <StatusChip tone={tone} icon={icon}>{label}</StatusChip>;
}
