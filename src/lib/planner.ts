/* ==========================================================================
   موتور پیشنهاد هوشمند برنامه — Backtracking با هرس شاخه‌های نامعتبر
   هیچ‌کدام از محدودیت‌ها داخل کامپوننت‌ها تکرار نمی‌شود.
   ========================================================================== */

import type { Course, Offering, PlanMetrics, PlannerSettings, Selection, Session } from './types';
import {
  countBusyDays,
  freeDays,
  maxGapMinutes,
  sessionsConflict,
  totalGapMinutes,
} from './conflict';
import { courseUnits } from './courses';
import { toFa, durationLabel } from './toFa';

export interface PlannerCandidate {
  courseId: string;
  offeringIds: string[];
}

export interface GeneratedPlan {
  items: Selection[];
  score: number;
  metrics: PlanMetrics;
  highlights: string[];
  warnings: string[];
}

export interface RejectedCourse {
  courseId: string;
  courseName: string;
  reason: string;
}

export interface PlannerResult {
  plans: GeneratedPlan[];
  examined: number;
  reason?: string;
  rejected: RejectedCourse[];
}

export interface PlannerInput {
  candidates: PlannerCandidate[];
  offerings: Offering[];
  courses: Course[];
  settings: PlannerSettings;
  maxResults?: number;
  /** بررسی ظرفیت؛ اگر false باشد ارائه‌های پر هم بررسی می‌شوند */
  checkCapacity?: boolean;
}

const MAX_NODES = 60000;

export interface ScorePart {
  label: string;
  delta: number;
}

/** امتیازدهی یک برنامه بر پایه معیارهای اعلام‌شده */
export function scorePlan(
  metrics: PlanMetrics,
  settings: PlannerSettings,
  extras: { morningSessions: number; eveningSessions: number; favoriteDaySessions: number; preferredProfessorSessions: number; crowdedDays: number },
): { score: number; parts: ScorePart[] } {
  const parts: ScorePart[] = [];

  const daysPenalty = -metrics.daysOnCampus * 2.5;
  parts.push({ label: 'روزهای حضور در دانشگاه', delta: daysPenalty });

  const gapPenalty = -(metrics.totalGapMinutes / 45);
  parts.push({ label: 'فاصله‌های خالی بین کلاس‌ها', delta: gapPenalty });

  const overGap = Math.max(0, metrics.maxGapMinutes - settings.maxGapMinutes);
  const overGapPenalty = -(overGap / 30) * 3;
  if (overGapPenalty < 0) {
    parts.push({ label: 'عبور از حداکثر فاصله مجاز', delta: overGapPenalty });
  }

  let preferenceDelta = 0;
  if (settings.morningPreference === 'morning') {
    preferenceDelta -= extras.eveningSessions * 1.5;
  } else if (settings.morningPreference === 'evening') {
    preferenceDelta -= extras.morningSessions * 1.5;
  }
  preferenceDelta += extras.favoriteDaySessions * 1;
  preferenceDelta += extras.preferredProfessorSessions * 2;
  if (preferenceDelta !== 0) {
    parts.push({ label: 'ترجیحات زمانی و استاد', delta: preferenceDelta });
  }

  if (extras.crowdedDays > 0) {
    parts.push({ label: 'روزهای پرتراکم', delta: -extras.crowdedDays * 1.5 });
  }

  const withinUnits = metrics.totalUnits >= settings.minUnits && metrics.totalUnits <= settings.maxUnits;
  parts.push({ label: 'محدوده واحد مجاز', delta: withinUnits ? 3 : -4 });

  const raw = 100 + parts.reduce((sum, p) => sum + p.delta, 0);
  const score = Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
  return { score, parts };
}

export function buildMetrics(
  items: Selection[],
  offeringsById: Map<string, Offering>,
  coursesById: Map<string, Course>,
): PlanMetrics {
  const sessions: Session[] = [];
  let units = 0;
  for (const item of items) {
    const offering = offeringsById.get(item.offeringId);
    const course = coursesById.get(item.courseId);
    if (course) units += courseUnits(course);
    if (offering) sessions.push(...offering.sessions);
  }
  const starts = sessions.map((s) => s.start);
  const ends = sessions.map((s) => s.end);
  return {
    totalUnits: units,
    courseCount: items.length,
    daysOnCampus: countBusyDays(sessions),
    totalGapMinutes: totalGapMinutes(sessions),
    maxGapMinutes: maxGapMinutes(sessions),
    earliestStart: starts.length ? Math.min(...starts) : 0,
    latestEnd: ends.length ? Math.max(...ends) : 0,
    freeDays: freeDays(sessions),
  };
}

function buildHighlights(metrics: PlanMetrics, settings: PlannerSettings): string[] {
  const highlights = ['بدون تداخل زمانی'];
  highlights.push(`${toFa(metrics.daysOnCampus)} روز حضور در دانشگاه`);
  if (metrics.totalGapMinutes === 0) {
    highlights.push('بدون فاصله خالی بین کلاس‌ها');
  } else {
    highlights.push(`مجموع فاصله خالی ${durationLabel(metrics.totalGapMinutes)}`);
  }
  if (metrics.maxGapMinutes <= settings.maxGapMinutes) {
    highlights.push('رعایت حداکثر فاصله مجاز');
  }
  return highlights;
}

function buildWarnings(metrics: PlanMetrics, settings: PlannerSettings): string[] {
  const warnings: string[] = [];
  if (metrics.maxGapMinutes > settings.maxGapMinutes) {
    warnings.push(`فاصله بین کلاس‌ها از حد مجاز (${durationLabel(settings.maxGapMinutes)}) بیشتر است`);
  }
  if (metrics.totalUnits > settings.maxUnits) {
    warnings.push(`واحدها از سقف مجاز (${toFa(settings.maxUnits)}) بیشتر است`);
  }
  if (metrics.totalUnits < settings.minUnits) {
    warnings.push(`واحدها از کف مجاز (${toFa(settings.minUnits)}) کمتر است`);
  }
  return warnings;
}

interface Option {
  courseId: string;
  offering: Offering;
}

/** جست‌وجوی عقب‌گرد برای یافتن بهترین ترکیب‌ها */
export function generatePlans(input: PlannerInput): PlannerResult {
  const { candidates, offerings, courses, settings } = input;
  const maxResults = input.maxResults ?? 4;
  const checkCapacity = input.checkCapacity ?? true;

  const offeringsById = new Map(offerings.map((o) => [o.id, o]));
  const coursesById = new Map(courses.map((c) => [c.id, c]));

  const rejected: RejectedCourse[] = [];
  const pools: Option[][] = [];

  for (const candidate of candidates) {
    const course = coursesById.get(candidate.courseId);
    const courseName = course?.name ?? 'درس ناشناخته';
    const all = candidate.offeringIds
      .map((id) => offeringsById.get(id))
      .filter((o): o is Offering => Boolean(o) && o!.active);

    if (!all.length) {
      rejected.push({ courseId: candidate.courseId, courseName, reason: 'هیچ ارائه فعالی برای این درس وجود ندارد' });
      continue;
    }

    const inWindow = all.filter((o) =>
      o.sessions.every((s) => s.start >= settings.earliestStart && s.end <= settings.latestEnd),
    );
    if (!inWindow.length) {
      rejected.push({
        courseId: candidate.courseId,
        courseName,
        reason: 'هیچ گروهی در بازه زمانی ترجیحی شما برگزار نمی‌شود',
      });
      continue;
    }

    const withCapacity = checkCapacity ? inWindow.filter((o) => o.enrolled < o.capacity) : inWindow;
    if (!withCapacity.length) {
      rejected.push({ courseId: candidate.courseId, courseName, reason: 'ظرفیت تمام گروه‌ها تکمیل است' });
      continue;
    }

    pools.push(
      withCapacity.map((offering) => ({ courseId: candidate.courseId, offering })),
    );
  }

  // مرتب‌سازی بر اساس تعداد گزینه — شاخه‌های کم‌گزینه ابتدا هرس می‌شوند
  pools.sort((a, b) => a.length - b.length);

  if (rejected.length) {
    return {
      plans: [],
      examined: 0,
      rejected,
      reason: 'برای برخی دروس هیچ گزینه معتبری وجود ندارد',
    };
  }

  const best: GeneratedPlan[] = [];
  const chosen: Option[] = [];
  const chosenSessions: Session[] = [];
  let examined = 0;
  let prunedByDays = 0;
  let prunedByConflict = 0;

  const evaluate = () => {
    const items: Selection[] = chosen.map((option) => ({
      courseId: option.courseId,
      offeringId: option.offering.id,
      backupOfferingIds: pools
        .find((pool) => pool[0]?.courseId === option.courseId)!
        .filter((o) => o.offering.id !== option.offering.id)
        .slice(0, 2)
        .map((o) => o.offering.id),
    }));
    const metrics = buildMetrics(items, offeringsById, coursesById);

    let morningSessions = 0;
    let eveningSessions = 0;
    let favoriteDaySessions = 0;
    let preferredProfessorSessions = 0;
    const perDay = new Map<number, number>();

    for (const option of chosen) {
      for (const session of option.offering.sessions) {
        if (session.start < 12 * 60) morningSessions += 1;
        if (session.start >= 14 * 60) eveningSessions += 1;
        if (settings.favoriteDays.includes(session.day)) favoriteDaySessions += 1;
        perDay.set(session.day, (perDay.get(session.day) ?? 0) + 1);
      }
      if (settings.preferredProfessors.includes(option.offering.professor)) {
        preferredProfessorSessions += option.offering.sessions.length;
      }
    }
    const crowdedDays = [...perDay.values()].filter((count) => count >= 3).length;

    const { score } = scorePlan(metrics, settings, {
      morningSessions,
      eveningSessions,
      favoriteDaySessions,
      preferredProfessorSessions,
      crowdedDays,
    });

    best.push({
      items,
      score,
      metrics,
      highlights: buildHighlights(metrics, settings),
      warnings: buildWarnings(metrics, settings),
    });
  };

  const dfs = (index: number) => {
    if (examined > MAX_NODES) return;
    if (index === pools.length) {
      examined += 1;
      evaluate();
      return;
    }

    for (const option of pools[index]) {
      const conflicts = option.offering.sessions.some((session) =>
        chosenSessions.some((picked) => sessionsConflict(session, picked)),
      );
      if (conflicts) {
        prunedByConflict += 1;
        continue;
      }
      const nextSessions = [...chosenSessions, ...option.offering.sessions];
      if (countBusyDays(nextSessions) > settings.maxDaysOnCampus) {
        prunedByDays += 1;
        continue;
      }

      chosen.push(option);
      chosenSessions.push(...option.offering.sessions);
      dfs(index + 1);
      chosen.pop();
      chosenSessions.length -= option.offering.sessions.length;
    }
  };

  if (pools.length) dfs(0);

  const unique = new Map<string, GeneratedPlan>();
  for (const plan of best) {
    const signature = plan.items.map((i) => i.offeringId).sort().join('|');
    const existing = unique.get(signature);
    if (!existing || existing.score < plan.score) unique.set(signature, plan);
  }

  const plans = [...unique.values()].sort((a, b) => b.score - a.score).slice(0, maxResults);

  if (!plans.length) {
    const hints: string[] = [];
    if (prunedByDays > prunedByConflict && prunedByDays > 0) {
      hints.push(
        `با محدودیت «حداکثر ${toFa(settings.maxDaysOnCampus)} روز حضور در هفته» ترکیب معتبری پیدا نشد؛ این عدد را افزایش دهید.`,
      );
    }
    if (prunedByConflict > 0) {
      hints.push('گروه‌های انتخابی با هم تداخل زمانی دارند؛ گروه‌های بیشتری را فعال کنید.');
    }
    if (settings.latestEnd - settings.earliestStart < 8 * 60) {
      hints.push('بازه زمانی ترجیحی شما بسیار محدود است؛ بازه را بازتر کنید.');
    }
    return {
      plans: [],
      examined,
      rejected: [],
      reason:
        hints.join(' ') ||
        'هیچ ترکیب معتبری با این دروس و محدودیت‌ها پیدا نشد. تعداد دروس یا محدودیت‌ها را تغییر دهید.',
    };
  }

  return { plans, examined, rejected: [] };
}

/** آیا یک مجموعه انتخاب، تداخل دارد؟ (برای مرور نهایی) */
export function hasConflict(items: Selection[], offerings: Offering[]): boolean {
  const byId = new Map(offerings.map((o) => [o.id, o]));
  const sessions: Session[] = [];
  for (const item of items) {
    const offering = byId.get(item.offeringId);
    if (!offering) continue;
    for (const session of offering.sessions) {
      if (sessions.some((picked) => sessionsConflict(session, picked))) return true;
      sessions.push(session);
    }
  }
  return false;
}
