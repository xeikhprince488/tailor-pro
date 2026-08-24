import { cn } from '@/lib/utils';
import { type OrderStatus } from '@/types';
import type { ReactNode } from 'react';

type BadgeVariant = OrderStatus | 'default' | 'primary' | 'success' | 'danger' | 'warning';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default:      'bg-slate-100 text-slate-700',
  primary:      'bg-blue-50 text-[#0D3791] border border-blue-100',
  Pending:      'bg-amber-50 text-[#583904] border border-amber-200',
  'In Progress':'bg-blue-50 text-[#0D3791] border border-blue-200',
  Ready:        'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Delivered:    'bg-slate-50 text-slate-500 border border-slate-200',
  Cancelled:    'bg-red-50 text-[#7F0B0B] border border-red-100',
  success:      'bg-emerald-50 text-emerald-700 border border-emerald-100',
  danger:       'bg-red-50 text-[#7F0B0B] border border-red-100',
  warning:      'bg-amber-50 text-[#583904] border border-amber-100',
};

export function Badge({ variant = 'default', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
