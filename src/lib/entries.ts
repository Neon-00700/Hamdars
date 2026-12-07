import type { Course, Offering, Selection, Session } from './types';
import { findConflicts } from './conflict';

export interface ScheduleEntry {
  course: Course;
  offering: Offering;
  sessions: Session[];
  conflict: boolean;
}

/** ساخت بلوک‌های برنامه هفتگی از انتخاب‌های کاربر */
export function buildEntries(
  items: Selection[],
  courses: Course[],
  offerings: Offering[],
): ScheduleEntry[] {
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const offeringById = new Map(offerings.map((offering) => [offering.id, offering]));

  const base = items
    .map((item) => {
      const course = courseById.get(item.courseId);
      const offering = offeringById.get(item.offeringId);
      if (!course || !offering) return null;
      return { course, offering, sessions: offering.sessions, conflict: false };
    })
    .filter((entry): entry is ScheduleEntry => Boolean(entry));

  const flatSessions = base.flatMap((entry) =>
    entry.sessions.map((session) => ({
      ...session,
      offeringId: entry.offering.id,
      courseId: entry.course.id,
      courseName: entry.course.name,
      offeringCode: entry.offering.code,
    })),
  );
  const conflicts = findConflicts(flatSessions);
  const conflictOfferingIds = new Set<string>();
  for (const conflict of conflicts) {
    conflictOfferingIds.add(conflict.a.offeringId);
    conflictOfferingIds.add(conflict.b.offeringId);
  }

  return base.map((entry) => ({
    ...entry,
    conflict: conflictOfferingIds.has(entry.offering.id),
  }));
}

export function totalSelectedUnits(items: Selection[], courses: Course[]): number {
  const byId = new Map(courses.map((course) => [course.id, course]));
  return items.reduce((sum, item) => {
    const course = byId.get(item.courseId);
    return sum + (course ? course.theoryUnits + course.practicalUnits : 0);
  }, 0);
}
