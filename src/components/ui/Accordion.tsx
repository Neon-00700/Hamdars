import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

export function Accordion({
  title,
  description,
  icon,
  trailing,
  defaultOpen = false,
  children,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn('accordion', open && 'is-open')}>
      <button
        type="button"
        className="accordion__head"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        {icon && <span className="icon-tile icon-tile--sm">{icon}</span>}
        <span className="stack-sm grow" style={{ gap: 0 }}>
          <span className="accordion__title">{title}</span>
          {description && <span className="accordion__desc">{description}</span>}
        </span>
        {trailing}
        <ChevronDown size={18} className="accordion__icon" />
      </button>
      {open && <div className="accordion__body">{children}</div>}
    </div>
  );
}
