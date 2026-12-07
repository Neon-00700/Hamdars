/* ==========================================================================
   منطق پیش‌نیاز و هم‌نیاز
   وضعیت هر درس پیش‌نیاز: گذرانده / در حال اخذ / گذرانده‌نشده
   پیش‌نیازی که در ترم جاری در حال اخذ است، هشدار مسدودکننده محسوب نمی‌شود.
   ========================================================================== */

import type { Course } from './types';

export type RequirementStatus = 'passed' | 'in-progress' | 'missing';

export interface RequirementCheck {
  courseId: string;
  courseCode: string;
  courseName: string;
  status: RequirementStatus;
  kind: 'prerequisite' | 'corequisite';
}

export function requirementStatus(
  courseId: string,
  passedIds: Iterable<string>,
  currentIds: Iterable<string> = [],
): RequirementStatus {
  const passed = passedIds instanceof Set ? passedIds : new Set(passedIds);
  if (passed.has(courseId)) return 'passed';
  const current = currentIds instanceof Set ? currentIds : new Set(currentIds);
  if (current.has(courseId)) return 'in-progress';
  return 'missing';
}

/** بررسی کامل پیش‌نیازها و هم‌نیازهای یک درس */
export function checkCourseRequirements(
  course: Course,
  courses: Course[],
  passedIds: string[],
  currentIds: string[] = [],
): RequirementCheck[] {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const checks: RequirementCheck[] = [];
  const push = (id: string, kind: 'prerequisite' | 'corequisite') => {
    const target = byId.get(id);
    if (!target) return;
    checks.push({
      courseId: id,
      courseCode: target.code,
      courseName: target.name,
      status: requirementStatus(id, passedIds, currentIds),
      kind,
    });
  };
  course.prerequisites.forEach((id) => push(id, 'prerequisite'));
  course.corequisites.forEach((id) => push(id, 'corequisite'));
  return checks;
}

export function hasBlockingRequirement(checks: RequirementCheck[]): boolean {
  return checks.some((c) => c.status === 'missing');
}

export function missingPrerequisites(checks: RequirementCheck[]): RequirementCheck[] {
  return checks.filter((c) => c.status === 'missing');
}

/** دروسی که پیش‌نیازهایشان برآورده شده (گذرانده یا در حال اخذ) */
export function eligibleCourses(
  courses: Course[],
  passedIds: string[],
  currentIds: string[],
  options: { includeCurrent?: boolean } = {},
): Course[] {
  const passed = new Set(passedIds);
  const current = new Set(currentIds);
  return courses.filter((course) => {
    if (!course.active) return false;
    if (passed.has(course.id)) return false;
    if (current.has(course.id) && !options.includeCurrent) return false;
    return course.prerequisites.every((id) => passed.has(id) || current.has(id));
  });
}

/** پیشنهاد دروس ترم بعد: اولویت با دروسی که هیچ پیش‌نیاز برآورده‌نشده ندارند */
export function suggestNextTerm(
  courses: Course[],
  passedIds: string[],
  currentIds: string[],
  limit = 6,
): Course[] {
  const candidates = eligibleCourses(courses, passedIds, currentIds);
  const passed = new Set(passedIds);
  const current = new Set(currentIds);
  return [...candidates]
    .sort((a, b) => {
      const unlockA = courses.filter((c) => c.prerequisites.includes(a.id)).length;
      const unlockB = courses.filter((c) => c.prerequisites.includes(b.id)).length;
      if (unlockA !== unlockB) return unlockB - unlockA;
      const readyA = a.prerequisites.filter((id) => passed.has(id)).length;
      const readyB = b.prerequisites.filter((id) => passed.has(id)).length;
      if (readyA !== readyB) return readyB - readyA;
      const inProgressA = a.prerequisites.filter((id) => current.has(id)).length;
      const inProgressB = b.prerequisites.filter((id) => current.has(id)).length;
      return inProgressA - inProgressB;
    })
    .slice(0, limit);
}

/** زنجیره وابستگی‌ها برای نمایش درخت پیش‌نیاز */
export function dependencyChain(
  courseId: string,
  courses: Course[],
  visited = new Set<string>(),
): { course: Course; depth: number }[] {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const result: { course: Course; depth: number }[] = [];
  const walk = (id: string, depth: number) => {
    if (visited.has(id) || depth > 4) return;
    visited.add(id);
    const course = byId.get(id);
    if (course) result.push({ course, depth });
    course?.prerequisites.forEach((p) => walk(p, depth + 1));
  };
  walk(courseId, 0);
  return result;
}
