import { describe, expect, it } from 'vitest';
import {
  countBusyDays,
  findConflicts,
  freeDays,
  groupByDay,
  maxGapMinutes,
  offeringsConflict,
  parityOverlap,
  sessionsConflict,
  sessionsForWeek,
  totalGapMinutes,
} from './conflict';
import type { Offering, Session } from './types';

const s = (day: number, start: number, end: number, parity: Session['parity'] = 'all'): Session => ({
  day,
  start,
  end,
  parity,
});

describe('sessionsConflict', () => {
  it('تداخل در بازه مشترک را تشخیص می‌دهد', () => {
    expect(sessionsConflict(s(0, 480, 600), s(0, 540, 660))).toBe(true);
  });

  it('اگر پایان یک کلاس برابر شروع کلاس بعدی باشد تداخل ندارد', () => {
    expect(sessionsConflict(s(0, 480, 600), s(0, 600, 720))).toBe(false);
    expect(sessionsConflict(s(0, 600, 720), s(0, 480, 600))).toBe(false);
  });

  it('روزهای مختلف تداخل ندارند', () => {
    expect(sessionsConflict(s(0, 480, 600), s(1, 480, 600))).toBe(false);
  });

  it('هفته زوج و فرد با هم مقایسه نمی‌شوند', () => {
    expect(sessionsConflict(s(0, 480, 600, 'odd'), s(0, 480, 600, 'even'))).toBe(false);
    expect(sessionsConflict(s(0, 480, 600, 'all'), s(0, 480, 600, 'even'))).toBe(true);
  });
});

describe('parityOverlap', () => {
  it('الگوی all با همه هفته‌ها مشترک است', () => {
    expect(parityOverlap('all', 'odd')).toBe(true);
    expect(parityOverlap('all', 'even')).toBe(true);
    expect(parityOverlap('odd', 'odd')).toBe(true);
    expect(parityOverlap('odd', 'even')).toBe(false);
  });
});

describe('findConflicts', () => {
  it('جلسات هم‌ارائه را با هم مقایسه نمی‌کند', () => {
    const owner = (offeringId: string, session: Session) => ({
      ...session,
      offeringId,
      courseId: offeringId,
      courseName: offeringId,
      offeringCode: offeringId,
    });
    const conflicts = findConflicts([
      owner('a', s(2, 480, 600)),
      owner('a', s(2, 540, 660)),
      owner('b', s(2, 540, 660)),
    ]);
    expect(conflicts).toHaveLength(2);
    expect(conflicts.every((conflict) => conflict.a.offeringId !== conflict.b.offeringId)).toBe(true);
  });
});

const offering = (id: string, sessions: Session[]): Offering => ({
  id,
  courseId: id,
  code: id,
  group: 1,
  professor: 'استاد',
  termId: '1403-2',
  capacity: 30,
  enrolled: 0,
  sessions,
  location: 'کلاس',
  active: true,
});

describe('offeringsConflict', () => {
  it('دو ارائه با جلسه‌های هم‌زمان تداخل دارند', () => {
    expect(offeringsConflict(offering('a', [s(1, 480, 600)]), offering('b', [s(1, 540, 660)]))).toBe(true);
    expect(offeringsConflict(offering('a', [s(1, 480, 600)]), offering('b', [s(1, 600, 720)]))).toBe(false);
  });
});

describe('تحلیل زمان‌بندی', () => {
  const sessions = [s(0, 480, 600), s(0, 780, 900), s(2, 600, 720), s(2, 720, 840)];

  it('تعداد روزهای حضور را می‌شمارد', () => {
    expect(countBusyDays(sessions)).toBe(2);
  });

  it('روزهای آزاد را محاسبه می‌کند', () => {
    expect(freeDays(sessions)).toBe(4);
  });

  it('فاصله خالی را بین کلاس‌های هر روز جمع می‌زند', () => {
    expect(totalGapMinutes(sessions)).toBe(180);
    expect(maxGapMinutes(sessions)).toBe(180);
    expect(groupByDay(sessions)).toHaveLength(2);
  });

  it('جلسات یک هفته را فیلتر می‌کند', () => {
    const mixed = [s(1, 480, 600, 'odd'), s(1, 600, 720, 'even'), s(1, 720, 840, 'all')];
    expect(sessionsForWeek(mixed, 'odd')).toHaveLength(2);
    expect(sessionsForWeek(mixed, 'even')).toHaveLength(2);
  });
});
