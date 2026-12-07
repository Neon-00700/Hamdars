import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { toFa } from '@/lib/toFa';
import { cn } from '@/components/ui';

export function UnitCounter({
  units,
  min,
  max,
  courseCount,
  compact,
}: {
  units: number;
  min: number;
  max: number;
  courseCount?: number;
  compact?: boolean;
}) {
  const percent = max > 0 ? Math.min(100, (units / max) * 100) : 0;
  const inRange = units >= min && units <= max;
  const remaining = Math.max(0, max - units);

  if (compact) {
    return (
      <div className="unit-counter unit-counter--compact">
        <span className="unit-counter__value num">{toFa(units)}</span>
        <span className="t-xs muted">واحد</span>
        <span className={cn('badge', inRange ? 'badge--success' : 'badge--warning')}>
          {inRange ? 'مجاز' : `حداقل ${toFa(min)}`}
        </span>
      </div>
    );
  }

  return (
    <div className="unit-counter">
      <div className="row-between">
        <span className="t-sm fw-bold">مجموع واحدهای انتخاب‌شده</span>
        <span className="unit-counter__badge num">{toFa(units)} واحد</span>
      </div>
      <div className="progress" style={{ height: 10 }}>
        <div
          className={cn('progress__bar', inRange ? 'progress__bar--success' : 'progress__bar--warning')}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="row-between t-xs muted">
        <span>حداقل مجاز: {toFa(min)}</span>
        <span>حداکثر مجاز: {toFa(max)}</span>
      </div>
      <div className={cn('unit-counter__status', inRange ? 'is-ok' : 'is-warn')}>
        {inRange ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
        <span>
          {inRange
            ? `${toFa(remaining)} واحد ظرفیت باقی‌مانده${courseCount ? ` • ${toFa(courseCount)} درس` : ''}`
            : units < min
              ? `حداقل ${toFa(min - units)} واحد دیگر لازم است`
              : `${toFa(units - max)} واحد بیش از سقف مجاز`}
        </span>
      </div>
    </div>
  );
}
