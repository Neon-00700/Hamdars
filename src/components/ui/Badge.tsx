import type { ReactNode } from 'react';
import { cn } from './cn';

type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'solid';

export function Badge({
  children,
  tone = 'neutral',
  icon,
  size,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  size?: 'lg';
  className?: string;
}) {
  return (
    <span className={cn('badge', `badge--${tone}`, size === 'lg' && 'badge--lg', className)}>
      {icon}
      {children}
    </span>
  );
}

export function Dot({ className }: { className?: string }) {
  return <span className={cn('badge__dot', className)} aria-hidden />;
}

export const STATUS_TONES: Record<string, Tone> = {
  new: 'primary',
  in_progress: 'warning',
  awaiting_student: 'info',
  answered: 'success',
  closed: 'neutral',
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
  passed: 'success',
  current: 'info',
  remaining: 'neutral',
  open: 'success',
  near: 'warning',
  full: 'danger',
};

export function StatusBadge({
  status,
  label,
  icon,
}: {
  status: string;
  label: string;
  icon?: ReactNode;
}) {
  const tone = STATUS_TONES[status] ?? 'neutral';
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}
