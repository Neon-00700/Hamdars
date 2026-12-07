/* ==========================================================================
   منطق تشخیص تداخل زمانی — مستقل از رابط کاربری
   قانون: دو جلسه در یک روز و با الگوی هفته مشترک، وقتی تداخل دارند که
   a.start < b.end && b.start < a.end
   اگر پایان یک کلاس دقیقاً برابر شروع کلاس بعدی باشد، تداخل نیست.
   ========================================================================== */

import type { Offering, Parity, Session } from './types';

/** آیا دو الگوی برگزاری در یک هفته مشترک هستند؟ */
export function parityOverlap(a: Parity, b: Parity): boolean {
  if (a === 'all' || b === 'all') return true;
  return a === b;
}

/** آیا دو جلسه با هم تداخل دارند؟ */
export function sessionsConflict(a: Session, b: Session): boolean {
  if (a.day !== b.day) return false;
  if (!parityOverlap(a.parity, b.parity)) return false;
  return a.start < b.end && b.start < a.end;
}

export interface SessionOwner extends Session {
  offeringId: string;
  courseId: string;
  courseName: string;
  offeringCode: string;
}

export interface ConflictDetail {
  day: number;
  start: number;
  end: number;
  a: SessionOwner;
  b: SessionOwner;
}

/** تداخل‌های داخل یک مجموعه جلسه */
export function findConflicts(sessions: SessionOwner[]): ConflictDetail[] {
  const conflicts: ConflictDetail[] = [];
  for (let i = 0; i < sessions.length; i += 1) {
    for (let j = i + 1; j < sessions.length; j += 1) {
      const a = sessions[i];
      const b = sessions[j];
      if (a.offeringId === b.offeringId) continue;
      if (sessionsConflict(a, b)) {
        conflicts.push({
          day: a.day,
          start: Math.max(a.start, b.start),
          end: Math.min(a.end, b.end),
          a,
          b,
        });
      }
    }
  }
  return conflicts;
}

export interface OfferingConflict {
  offering: Offering;
  conflicts: ConflictDetail[];
}

/** آیا ارائه تازه با ارائه‌های انتخاب‌شده تداخل دارد؟ */
export function conflictsWithSelection(
  candidate: Offering,
  candidateName: string,
  selected: { offering: Offering; courseName: string }[],
): ConflictDetail[] {
  const result: ConflictDetail[] = [];
  for (const item of selected) {
    if (item.offering.id === candidate.id) continue;
    for (const a of candidate.sessions) {
      for (const b of item.offering.sessions) {
        if (!sessionsConflict(a, b)) continue;
        result.push({
          day: a.day,
          start: Math.max(a.start, b.start),
          end: Math.min(a.end, b.end),
          a: {
            ...a,
            offeringId: candidate.id,
            courseId: candidate.courseId,
            courseName: candidateName,
            offeringCode: candidate.code,
          },
          b: {
            ...b,
            offeringId: item.offering.id,
            courseId: item.offering.courseId,
            courseName: item.courseName,
            offeringCode: item.offering.code,
          },
        });
      }
    }
  }
  return result;
}

/** آیا دو ارائه با هم تداخل دارند؟ */
export function offeringsConflict(a: Offering, b: Offering): boolean {
  if (a.id === b.id) return false;
  return a.sessions.some((sa) => b.sessions.some((sb) => sessionsConflict(sa, sb)));
}

/** جلسات مربوط به یک هفته مشخص (زوج یا فرد) */
export function sessionsForWeek<T extends Session>(sessions: T[], week: 'odd' | 'even'): T[] {
  return sessions.filter((s) => s.parity === 'all' || s.parity === week);
}

export function sessionKey(session: Session): string {
  return `${session.day}-${session.start}-${session.end}-${session.parity}`;
}

/** تعداد روزهای حضور در دانشگاه */
export function countBusyDays(sessions: Session[]): number {
  return new Set(sessions.map((s) => s.day)).size;
}

export interface DaySchedule {
  day: number;
  sessions: Session[];
  gaps: number[];
  firstStart: number;
  lastEnd: number;
  gapTotal: number;
}

/** چیدمان جلسات به تفکیک روز + فاصله‌های خالی بین کلاس‌ها */
export function groupByDay(sessions: Session[]): DaySchedule[] {
  const map = new Map<number, Session[]>();
  for (const session of sessions) {
    const list = map.get(session.day) ?? [];
    list.push(session);
    map.set(session.day, list);
  }
  const result: DaySchedule[] = [];
  for (const [day, list] of [...map.entries()].sort((a, b) => a[0] - b[0])) {
    const sorted = [...list].sort((a, b) => a.start - b.start);
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i += 1) {
      gaps.push(Math.max(0, sorted[i].start - sorted[i - 1].end));
    }
    result.push({
      day,
      sessions: sorted,
      gaps,
      firstStart: sorted[0]?.start ?? 0,
      lastEnd: sorted[sorted.length - 1]?.end ?? 0,
      gapTotal: gaps.reduce((sum, g) => sum + g, 0),
    });
  }
  return result;
}

export function totalGapMinutes(sessions: Session[]): number {
  return groupByDay(sessions).reduce((sum, d) => sum + d.gapTotal, 0);
}

export function maxGapMinutes(sessions: Session[]): number {
  return groupByDay(sessions).reduce((max, d) => Math.max(max, ...d.gaps, 0), 0);
}

export function freeDays(sessions: Session[], days = 6): number {
  const busy = new Set(sessions.map((s) => s.day));
  let free = 0;
  for (let day = 0; day < days; day += 1) {
    if (!busy.has(day)) free += 1;
  }
  return free;
}
