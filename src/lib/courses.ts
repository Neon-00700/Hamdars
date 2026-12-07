/* ==========================================================================
   کمک‌تابع‌های مشترک درس و ارائه
   ========================================================================== */

import { PARITY_LABELS, type Course, type Offering, type Selection, type Session } from './types';
import { dayLabel, timeRange, toFa } from './toFa';
import { sessionsForWeek } from './conflict';

export function courseUnits(course: Course): number {
  return course.theoryUnits + course.practicalUnits;
}

export function totalUnits(items: Selection[], courses: Course[]): number {
  const byId = new Map(courses.map((c) => [c.id, c]));
  return items.reduce((sum, item) => sum + (byId.get(item.courseId) ? courseUnits(byId.get(item.courseId)!) : 0), 0);
}

export function capacityStatus(offering: Offering): 'open' | 'near' | 'full' {
  if (offering.enrolled >= offering.capacity) return 'full';
  const ratio = offering.capacity === 0 ? 1 : offering.enrolled / offering.capacity;
  return ratio >= 0.85 ? 'near' : 'open';
}

export function remainingSeats(offering: Offering): number {
  return Math.max(0, offering.capacity - offering.enrolled);
}

export function groupLabel(offering: Offering): string {
  return `گروه ${toFa(offering.group)}`;
}

export function sessionsSummary(
  sessions: Session[],
  week: 'odd' | 'even' = 'odd',
): string {
  const filtered = sessionsForWeek(sessions, week);
  if (!filtered.length) return 'بدون جلسه در این هفته';
  return filtered
    .sort((a, b) => a.day - b.day || a.start - b.start)
    .map((s) => `${dayLabel(s.day)} ${timeRange(s.start, s.end)}`)
    .join(' • ');
}

export function sessionParityLabel(sessions: Session[]): string {
  const parities = new Set(sessions.map((s) => s.parity));
  if (parities.size === 0) return '—';
  if (parities.size > 1) return 'ترکیبی';
  return PARITY_LABELS[[...parities][0]];
}

export function courseColorIndex(courseId: string, courses: Course[]): number {
  const course = courses.find((c) => c.id === courseId);
  const index = course?.colorIndex ?? 1;
  return ((index - 1) % 8) + 1;
}

export function colorVars(colorIndex: number): {
  background: string;
  color: string;
  borderColor: string;
  bar: string;
} {
  const index = ((colorIndex - 1) % 8) + 1;
  return {
    background: `var(--course-${index}-bg)`,
    color: `var(--course-${index}-fg)`,
    borderColor: `var(--course-${index}-bar)`,
    bar: `var(--course-${index}-bar)`,
  };
}

/** زمان‌های استاندارد برنامه هفتگی */
export const TIME_SLOTS = [
  { start: 8 * 60, end: 10 * 60, label: '۸:۰۰ – ۱۰:۰۰' },
  { start: 10 * 60, end: 12 * 60, label: '۱۰:۰۰ – ۱۲:۰۰' },
  { start: 12 * 60, end: 14 * 60, label: '۱۲:۰۰ – ۱۴:۰۰' },
  { start: 14 * 60, end: 16 * 60, label: '۱۴:۰۰ – ۱۶:۰۰' },
  { start: 16 * 60, end: 18 * 60, label: '۱۶:۰۰ – ۱۸:۰۰' },
];

export function findCourse(courses: Course[], courseId: string): Course | undefined {
  return courses.find((c) => c.id === courseId);
}

export function findOffering(offerings: Offering[], offeringId: string): Offering | undefined {
  return offerings.find((o) => o.id === offeringId);
}

export function sortByCode<T extends { code: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.code.localeCompare(b.code, 'en'));
}
