import type { ScheduleEntry } from '@/lib/entries';
import { colorVars, groupLabel } from '@/lib/courses';
import { dayLabel, timeRange, toFa } from '@/lib/toFa';
import { PARITY_LABELS } from '@/lib/types';
import { cn } from '@/components/ui';
import { TriangleAlert } from 'lucide-react';

export type { ScheduleEntry };

/** بلوک درس در جدول هفتگی */
export function CourseBlock({
  entry,
  onClick,
  compact,
  style,
}: {
  entry: ScheduleEntry;
  onClick?: () => void;
  compact?: boolean;
  style?: React.CSSProperties;
}) {
  const { course, offering, sessions, conflict } = entry;
  const colors = colorVars(course.colorIndex);
  const first = sessions[0];

  return (
    <button
      type="button"
      className={cn('course-block', conflict && 'is-conflict', compact && 'is-compact')}
      style={{
        ...style,
        background: colors.background,
        color: colors.color,
        borderColor: conflict ? 'var(--color-danger)' : 'transparent',
      }}
      onClick={onClick}
      title={`${course.name} — ${offering.professor} — ${groupLabel(offering)} — کد ارائه ${offering.code}`}
    >
      <span className="course-block__bar" style={{ background: colors.bar }} aria-hidden />
      <span className="course-block__body">
        <span className="course-block__title">{course.name}</span>
        {first && (
          <span className="course-block__meta">
            {timeRange(first.start, first.end)}
            {first.parity !== 'all' && ` • ${PARITY_LABELS[first.parity]}`}
          </span>
        )}
        {!compact && (
          <>
            <span className="course-block__meta">
              کد ارائه {toFa(offering.code)} • {groupLabel(offering)}
            </span>
            <span className="course-block__meta">{offering.professor}</span>
          </>
        )}
      </span>
      {conflict && (
        <span className="course-block__warn" title="تداخل زمانی">
          <TriangleAlert size={14} />
        </span>
      )}
    </button>
  );
}

/** کارت درس در نمای لیستی و موبایل */
export function CourseListItem({
  entry,
  onClick,
  children,
  compact,
}: {
  entry: ScheduleEntry;
  onClick?: () => void;
  children?: React.ReactNode;
  compact?: boolean;
}) {
  const { course, offering, sessions, conflict } = entry;
  const colors = colorVars(course.colorIndex);
  return (
    <div
      className={cn('course-list-item', conflict && 'is-conflict')}
      style={{ background: colors.background, color: colors.color }}
    >
      <span className="course-list-item__bar" style={{ background: colors.bar }} aria-hidden />
      <button type="button" className="course-list-item__main" onClick={onClick}>
        <span className="row-between gap-2" style={{ width: '100%' }}>
          <span className="fw-bold t-sm">{course.name}</span>
          <span className="t-xs num" style={{ opacity: 0.85 }}>
            {toFa(course.code)}
          </span>
        </span>
        <span className="t-xs" style={{ opacity: 0.9 }}>
          {sessions.map((session) => `${dayLabel(session.day)} ${timeRange(session.start, session.end)}`).join(' • ')}
          {' — '}
          {groupLabel(offering)}
        </span>
        {!compact && (
          <span className="t-xs" style={{ opacity: 0.8 }}>
            {offering.professor} • {offering.location} • کد ارائه {toFa(offering.code)}
          </span>
        )}
      </button>
      {children}
    </div>
  );
}
