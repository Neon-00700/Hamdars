import { TriangleAlert } from 'lucide-react';
import type { ConflictDetail } from '@/lib/conflict';
import { dayLabel, timeRange, toFa } from '@/lib/toFa';

export function ConflictAlert({ conflicts, compact }: { conflicts: ConflictDetail[]; compact?: boolean }) {
  if (!conflicts.length) return null;
  return (
    <div className="notice notice--danger">
      <TriangleAlert size={18} className="notice__icon" />
      <div className="stack-sm" style={{ gap: 4 }}>
        <strong>
          {toFa(conflicts.length)} تداخل زمانی در برنامه شما وجود دارد
        </strong>
        {!compact && (
          <ul className="stack-sm" style={{ gap: 2 }}>
            {conflicts.map((conflict, index) => (
              <li key={`${conflict.a.offeringId}-${conflict.b.offeringId}-${index}`} className="t-xs">
                {dayLabel(conflict.day)} {timeRange(conflict.start, conflict.end)} — «{conflict.a.courseName}»
                (کد {toFa(conflict.a.offeringCode)}) با «{conflict.b.courseName}» (کد{' '}
                {toFa(conflict.b.offeringCode)})
                {conflict.a.parity !== 'all' || conflict.b.parity !== 'all' ? ' در همان هفته' : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function RequirementAlert({
  title,
  items,
  tone = 'warning',
}: {
  title: string;
  items: string[];
  tone?: 'warning' | 'danger' | 'info';
}) {
  if (!items.length) return null;
  return (
    <div className={`notice notice--${tone}`}>
      <TriangleAlert size={18} className="notice__icon" />
      <div className="stack-sm" style={{ gap: 2 }}>
        <strong>{title}</strong>
        {items.map((item) => (
          <span key={item} className="t-xs">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
