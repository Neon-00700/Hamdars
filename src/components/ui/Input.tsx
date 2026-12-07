import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown, Search, TriangleAlert } from 'lucide-react';
import { cn } from './cn';

interface FieldShellProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, hint, error, required, htmlFor, children, className }: FieldShellProps) {
  return (
    <div className={cn('field', error && 'control--invalid', className)}>
      {label && (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
          {required && <span className="req">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <span className="field__error">
          <TriangleAlert size={13} /> {error}
        </span>
      ) : (
        hint && <span className="field__hint">{hint}</span>
      )}
    </div>
  );
}

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
  wrapClassName?: string;
}

export function TextField({
  label,
  hint,
  error,
  leadingIcon,
  trailing,
  wrapClassName,
  className,
  id,
  required,
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
      <div className={cn('input-wrap', Boolean(trailing) && 'input-wrap--end', wrapClassName)}>
        {leadingIcon && <span className="input-wrap__icon">{leadingIcon}</span>}
        <input id={inputId} className={cn('input', className)} {...rest} />
        {trailing && <span className="input-wrap__icon input-wrap__icon--end">{trailing}</span>}
      </div>
    </Field>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = 'جست‌وجو…',
  className,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={cn('search-field', className)}>
      <div className="input-wrap">
        <span className="input-wrap__icon">
          <Search size={18} />
        </span>
        <input
          className="input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          type="search"
        />
      </div>
    </div>
  );
}

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  wrapClassName?: string;
}

export function SelectField({
  label,
  hint,
  error,
  children,
  className,
  id,
  required,
  wrapClassName,
  ...rest
}: SelectFieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={selectId} className={wrapClassName}>
      <div className="input-wrap">
        <select id={selectId} className={cn('select', className)} {...rest}>
          {children}
        </select>
        <span className="input-wrap__icon input-wrap__icon--end" aria-hidden>
          <ChevronDown size={16} />
        </span>
      </div>
    </Field>
  );
}

export interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function TextAreaField({ label, hint, error, className, id, required, ...rest }: TextAreaFieldProps) {
  const autoId = useId();
  const areaId = id ?? autoId;
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={areaId}>
      <textarea id={areaId} className={cn('textarea', className)} {...rest} />
    </Field>
  );
}
