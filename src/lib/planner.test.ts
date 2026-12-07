import { describe, expect, it } from 'vitest';
import { buildMetrics, generatePlans, hasConflict, scorePlan, type PlannerInput } from './planner';
import type { Course, Offering, PlannerSettings, Session } from './types';

const settings: PlannerSettings = {
  maxDaysOnCampus: 4,
  earliestStart: 8 * 60,
  latestEnd: 18 * 60,
  maxGapMinutes: 120,
  preferredParity: 'all',
  favoriteDays: [0, 2],
  morningPreference: 'morning',
  preferredProfessors: ['دکتر کریمی'],
  minUnits: 12,
  maxUnits: 20,
};

const course = (id: string, units = 3): Course => ({
  id,
  majorId: 'm',
  code: id,
  name: `درس ${id}`,
  theoryUnits: units,
  practicalUnits: 0,
  kind: 'core',
  prerequisites: [],
  corequisites: [],
  colorIndex: 1,
  active: true,
});

const session = (day: number, start: number, end: number): Session => ({ day, start, end, parity: 'all' });

const offering = (
  id: string,
  courseId: string,
  sessions: Session[],
  extras: Partial<Offering> = {},
): Offering => ({
  id,
  courseId,
  code: id,
  group: 1,
  professor: 'دکتر کریمی',
  termId: '1403-2',
  capacity: 30,
  enrolled: 10,
  sessions,
  location: 'کلاس ۱۰۱',
  active: true,
  ...extras,
});

const courses = [course('a'), course('b'), course('c')];

const offerings: Offering[] = [
  // درس a: دو گروه بدون تداخل با هم
  offering('a1', 'a', [session(0, 480, 600)]),
  offering('a2', 'a', [session(1, 600, 720)]),
  // درس b
  offering('b1', 'b', [session(0, 540, 660)]),
  offering('b2', 'b', [session(2, 480, 600)]),
  // درس c
  offering('c1', 'c', [session(1, 480, 600)]),
  offering('c2', 'c', [session(3, 480, 600)]),
];

const baseInput: PlannerInput = {
  candidates: [
    { courseId: 'a', offeringIds: ['a1', 'a2'] },
    { courseId: 'b', offeringIds: ['b1', 'b2'] },
    { courseId: 'c', offeringIds: ['c1', 'c2'] },
  ],
  offerings,
  courses,
  settings,
  maxResults: 6,
};

describe('generatePlans', () => {
  it('برنامه‌های بدون تداخل تولید می‌کند', () => {
    const result = generatePlans(baseInput);
    expect(result.plans.length).toBeGreaterThan(0);
    for (const plan of result.plans) {
      expect(plan.items).toHaveLength(3);
      expect(hasConflict(plan.items, offerings)).toBe(false);
    }
  });

  it('ترکیب a1 و b1 را که تداخل دارند حذف می‌کند', () => {
    const result = generatePlans(baseInput);
    for (const plan of result.plans) {
      const ids = plan.items.map((item) => item.offeringId);
      expect(ids.includes('a1') && ids.includes('b1')).toBe(false);
    }
  });

  it('محدودیت روزهای حضور را رعایت می‌کند', () => {
    const result = generatePlans({ ...baseInput, settings: { ...settings, maxDaysOnCampus: 1 } });
    expect(result.plans.every((plan) => plan.metrics.daysOnCampus <= 1)).toBe(true);
  });

  it('اگر روز موردنیاز بیشتر از محدودیت باشد برنامه نمی‌سازد و دلیل می‌دهد', () => {
    const result = generatePlans({
      ...baseInput,
      candidates: [
        { courseId: 'a', offeringIds: ['a1'] },
        { courseId: 'c', offeringIds: ['c2'] },
      ],
      settings: { ...settings, maxDaysOnCampus: 1 },
    });
    expect(result.plans).toHaveLength(0);
    expect(result.reason).toBeTruthy();
  });

  it('ارائه‌های پر را کنار می‌گذارد', () => {
    const fullOfferings = [
      offering('a1', 'a', [session(0, 480, 600)], { enrolled: 30 }),
      offering('a2', 'a', [session(1, 600, 720)]),
    ];
    const result = generatePlans({
      candidates: [{ courseId: 'a', offeringIds: ['a1', 'a2'] }],
      offerings: fullOfferings,
      courses,
      settings,
    });
    expect(result.plans[0].items[0].offeringId).toBe('a2');
  });

  it('اگر همه گروه‌ها پر باشند دلیل مشخص می‌دهد', () => {
    const result = generatePlans({
      candidates: [{ courseId: 'a', offeringIds: ['a1'] }],
      offerings: [offering('a1', 'a', [session(0, 480, 600)], { enrolled: 30, capacity: 30 })],
      courses,
      settings,
    });
    expect(result.plans).toHaveLength(0);
    expect(result.rejected[0].reason).toContain('ظرفیت');
  });

  it('گروه خارج از بازه زمانی ترجیحی را نمی‌پذیرد', () => {
    const result = generatePlans({
      candidates: [{ courseId: 'a', offeringIds: ['a1'] }],
      offerings: [offering('a1', 'a', [session(0, 20 * 60, 21 * 60)])],
      courses,
      settings,
    });
    expect(result.plans).toHaveLength(0);
    expect(result.rejected[0].reason).toContain('بازه زمانی');
  });

  it('برای هر درس گروه‌های پشتیبان پیشنهاد می‌دهد', () => {
    const result = generatePlans({
      candidates: [{ courseId: 'a', offeringIds: ['a1', 'a2'] }],
      offerings,
      courses,
      settings,
    });
    expect(result.plans[0].items[0].backupOfferingIds.length).toBeGreaterThan(0);
  });
});

describe('buildMetrics', () => {
  it('واحد، روز و فاصله‌ها را محاسبه می‌کند', () => {
    const metrics = buildMetrics(
      [
        { courseId: 'a', offeringId: 'a1', backupOfferingIds: [] },
        { courseId: 'c', offeringId: 'c1', backupOfferingIds: [] },
      ],
      new Map(offerings.map((item) => [item.id, item])),
      new Map(courses.map((item) => [item.id, item])),
    );
    expect(metrics.totalUnits).toBe(6);
    expect(metrics.courseCount).toBe(2);
    expect(metrics.daysOnCampus).toBe(2);
    expect(metrics.totalGapMinutes).toBe(0);
  });
});

describe('scorePlan', () => {
  const metrics = {
    totalUnits: 15,
    courseCount: 5,
    daysOnCampus: 3,
    totalGapMinutes: 60,
    maxGapMinutes: 60,
    earliestStart: 480,
    latestEnd: 840,
    freeDays: 3,
  };

  it('امتیاز در بازه ۰ تا ۱۰۰ است', () => {
    const { score } = scorePlan(metrics, settings, {
      morningSessions: 4,
      eveningSessions: 1,
      favoriteDaySessions: 2,
      preferredProfessorSessions: 3,
      crowdedDays: 0,
    });
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it('برنامه با روزهای کمتر امتیاز بیشتری می‌گیرد', () => {
    const common = {
      morningSessions: 4,
      eveningSessions: 0,
      favoriteDaySessions: 0,
      preferredProfessorSessions: 0,
      crowdedDays: 0,
    };
    const fewerDays = scorePlan({ ...metrics, daysOnCampus: 2 }, settings, common).score;
    const moreDays = scorePlan({ ...metrics, daysOnCampus: 5 }, settings, common).score;
    expect(fewerDays).toBeGreaterThan(moreDays);
  });

  it('واحد خارج از محدوده مجاز امتیاز را کم می‌کند', () => {
    const common = {
      morningSessions: 0,
      eveningSessions: 0,
      favoriteDaySessions: 0,
      preferredProfessorSessions: 0,
      crowdedDays: 0,
    };
    const inRange = scorePlan({ ...metrics, totalUnits: 15 }, settings, common).score;
    const outOfRange = scorePlan({ ...metrics, totalUnits: 24 }, settings, common).score;
    expect(inRange).toBeGreaterThan(outOfRange);
  });
});
