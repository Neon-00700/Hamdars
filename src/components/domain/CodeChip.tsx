import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toFa } from '@/lib/toFa';
import { cn } from '@/components/ui';

/** کد ارائه — با یک کلیک کپی می‌شود؛ برای انتخاب سریع در سامانه دانشگاه */
export function CodeChip({
  code,
  label = 'کد ارائه',
  latin = false,
  className,
}: {
  code: string;
  label?: string;
  latin?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* در محیط بدون دسترسی، فقط بازخورد نمایشی */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      className={cn('copy-chip', className)}
      onClick={(event) => {
        event.stopPropagation();
        void copy();
      }}
      title={`${label} ${code} — برای کپی کلیک کنید`}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      <span className="t-xs muted" style={{ fontWeight: 500 }}>
        {label}
      </span>
      <span>{latin ? code : toFa(code)}</span>
    </button>
  );
}
