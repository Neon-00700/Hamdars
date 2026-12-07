import type { ReactNode } from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty__icon">{icon}</span>
      <h3 className="empty__title">{title}</h3>
      {description && <p className="empty__desc">{description}</p>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

export function Skeleton({ width = '100%', height = 16 }: { width?: string | number; height?: number }) {
  return <div className="skeleton" style={{ width, height }} aria-hidden />;
}

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="stack-sm">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="row gap-3" style={{ padding: '8px 0' }}>
          <Skeleton width={42} height={42} />
          <div className="stack-sm grow">
            <Skeleton width="45%" height={12} />
            <Skeleton width="70%" height={10} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'primary',
  label,
}: {
  value: number;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="stack-sm" style={{ gap: 6 }}>
      {label && (
        <div className="row-between t-xs">
          <span className="muted">{label}</span>
          <span className="fw-bold num">{Math.round(clamped)}٪</span>
        </div>
      )}
      <div
        className="progress"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`progress__bar progress__bar--${tone}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
