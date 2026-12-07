import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from './cn';

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label className={cn('check', className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      <span className="check__box" aria-hidden>
        <Check size={14} strokeWidth={3} />
      </span>
      {label && (
        <span className="stack-sm" style={{ gap: 0 }}>
          <span>{label}</span>
          {description && <span className="t-xs faint">{description}</span>}
        </span>
      )}
    </label>
  );
}

export function Radio({
  checked,
  onChange,
  label,
  description,
  name,
}: {
  checked: boolean;
  onChange: () => void;
  label: ReactNode;
  description?: string;
  name?: string;
}) {
  return (
    <label className="check check--radio">
      <input type="radio" checked={checked} onChange={onChange} name={name} />
      <span className="check__box" aria-hidden />
      <span className="stack-sm" style={{ gap: 0 }}>
        <span>{label}</span>
        {description && <span className="t-xs faint">{description}</span>}
      </span>
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="switch">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      <span className="switch__track" aria-hidden>
        <span className="switch__thumb" />
      </span>
      {label && <span className="t-sm">{label}</span>}
    </label>
  );
}

export function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="setting-row">
      <div className="setting-row__text">
        <span className="setting-row__title">{title}</span>
        {description && <span className="setting-row__desc">{description}</span>}
      </div>
      <div className="row gap-2">{children}</div>
    </div>
  );
}
