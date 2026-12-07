import { Copy, Pencil, Star, Trash2, CalendarDays, Layers, Sun, Moon, Clock } from 'lucide-react';
import type { SavedPlan } from '@/lib/types';
import { toFa, durationLabel } from '@/lib/toFa';
import { cn } from '@/components/ui';

const TONE_ICONS = [Star, CalendarDays, Sun, Moon];

export function PlanCard({
  plan,
  index,
  active,
  best,
  onSelect,
  onEdit,
  onDuplicate,
  onDelete,
  onCompare,
  compareChecked,
}: {
  plan: SavedPlan;
  index: number;
  active?: boolean;
  best?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onCompare?: (checked: boolean) => void;
  compareChecked?: boolean;
}) {
  const metrics = plan.metrics;
  const Icon = TONE_ICONS[index % TONE_ICONS.length];

  return (
    <div className={cn('plan-card', active && 'is-active')}>
      <button type="button" className="plan-card__main" onClick={onSelect} aria-pressed={active}>
        <span className="plan-card__head">
          <span className="plan-card__title">
            {best && <Star size={15} fill="currentColor" />}
            {plan.name}
          </span>
          <Icon size={17} className="plan-card__icon" />
        </span>
        <span className="plan-card__metrics">
          <span>{metrics ? `${toFa(metrics.totalUnits)} واحد` : `${toFa(plan.items.length)} درس`}</span>
          <span className="plan-card__sep" aria-hidden>|</span>
          <span>{metrics ? `${toFa(metrics.daysOnCampus)} روز` : '—'}</span>
          <span className="plan-card__sep" aria-hidden>|</span>
          <span>{metrics ? (metrics.totalGapMinutes ? durationLabel(metrics.totalGapMinutes) + ' فاصله' : 'بدون فاصله') : '—'}</span>
        </span>
        <span className="plan-card__meta">
          {plan.source === 'smart' ? 'پیشنهاد هوشمند' : 'دستی'}
          {typeof plan.score === 'number' && ` • امتیاز ${toFa(Math.round(plan.score))}`}
        </span>
      </button>

      <div className="plan-card__actions">
        {onCompare && (
          <label className="check t-xs" title="افزودن به مقایسه">
            <input type="checkbox" checked={Boolean(compareChecked)} onChange={(event) => onCompare(event.target.checked)} />
            <span className="check__box" aria-hidden />
            مقایسه
          </label>
        )}
        {onEdit && (
          <button type="button" className="icon-mini" onClick={onEdit} title="ویرایش نام" aria-label="ویرایش نام برنامه">
            <Pencil size={14} />
          </button>
        )}
        {onDuplicate && (
          <button type="button" className="icon-mini" onClick={onDuplicate} title="کپی برنامه" aria-label="کپی برنامه">
            <Copy size={14} />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            className="icon-mini icon-mini--danger"
            onClick={onDelete}
            title="حذف برنامه"
            aria-label="حذف برنامه"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export function PlanMetricsRow({ plan }: { plan: SavedPlan }) {
  if (!plan.metrics) return null;
  const { totalUnits, daysOnCampus, totalGapMinutes, courseCount, freeDays } = plan.metrics;
  return (
    <div className="plan-metrics">
      <span>
        <Layers size={14} /> {toFa(totalUnits)} واحد
      </span>
      <span>
        <CalendarDays size={14} /> {toFa(daysOnCampus)} روز حضور
      </span>
      <span>
        <Clock size={14} /> {totalGapMinutes ? durationLabel(totalGapMinutes) : 'بدون فاصله'} خالی
      </span>
      <span>
        <Sun size={14} /> {toFa(freeDays)} روز آزاد
      </span>
      <span className="muted">{toFa(courseCount)} درس</span>
    </div>
  );
}
