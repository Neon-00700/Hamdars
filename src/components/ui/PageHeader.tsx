import type { ReactNode } from 'react';

export function PageHeader({
  title,
  icon,
  subtitle,
  actions,
  children,
}: {
  title: string;
  icon?: ReactNode;
  subtitle?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div className="page-head__titles">
        <h1 className="page-head__title">
          {title}
          {icon}
        </h1>
        {subtitle && <p className="page-head__sub">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="page-head__actions">{actions}</div>}
    </div>
  );
}

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `stack-lg ${className}` : 'stack-lg'}>{children}</div>;
}
