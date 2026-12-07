import type { ReactNode } from 'react';
import { cn } from './cn';

export function Card({
  children,
  className,
  pad = true,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  pad?: boolean;
  as?: 'div' | 'section' | 'article';
}) {
  return <Tag className={cn('card', pad && 'card--pad', className)}>{children}</Tag>;
}

export function SectionCard({
  title,
  icon,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: ReactNode;
  icon?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section className={cn('card', 'card--pad', className)} id={id}>
      {(title || action) && (
        <header className="card__head">
          <div>
            {title && (
              <h2 className="card__title">
                {icon}
                {title}
              </h2>
            )}
            {subtitle && <p className="card__sub">{subtitle}</p>}
          </div>
          {action && <div className="row gap-2">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'primary',
  onClick,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: ReactNode;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'teal';
  onClick?: () => void;
}) {
  const content = (
    <>
      <div className="stat__text">
        <span className="stat__label">{label}</span>
        <span className="stat__value num">{value}</span>
        {hint && <span className="stat__hint">{hint}</span>}
      </div>
      <span className="stat__icon">{icon}</span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={cn('stat', `stat--tone-${tone}`)} onClick={onClick} style={{ textAlign: 'start' }}>
        {content}
      </button>
    );
  }
  return <div className={cn('stat', `stat--tone-${tone}`)}>{content}</div>;
}
