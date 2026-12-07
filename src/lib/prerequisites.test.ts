import { describe, expect, it } from 'vitest';
import {
  checkCourseRequirements,
  eligibleCourses,
  hasBlockingRequirement,
  requirementStatus,
  suggestNextTerm,
} from './prerequisites';
import type { Course } from './types';

const course = (
  id: string,
  prerequisites: string[] = [],
  extras: Partial<Course> = {},
): Course => ({
  id,
  majorId: 'm',
  code: id.replace(/\D/g, '').padEnd(4, '0'),
  name: id,
  theoryUnits: 3,
  practicalUnits: 0,
  kind: 'core',
  prerequisites,
  corequisites: [],
  colorIndex: 1,
  active: true,
  ...extras,
});

const courses = [
  course('c1'),
  course('c2', ['c1']),
  course('c3', ['c2']),
  course('c4', ['c3']),
  course('c5', ['c1']),
];

describe('requirementStatus', () => {
  it('وضعیت گذرانده، در حال اخذ و ناقص را تشخیص می‌دهد', () => {
    expect(requirementStatus('c1', ['c1'])).toBe('passed');
    expect(requirementStatus('c2', [], ['c2'])).toBe('in-progress');
    expect(requirementStatus('c3', ['c1'])).toBe('missing');
  });

  it('درس در حال اخذ بر وضعیت گذرانده اولویت ندارد', () => {
    expect(requirementStatus('c1', ['c1'], ['c1'])).toBe('passed');
  });
});

describe('checkCourseRequirements', () => {
  it('پیش‌نیاز و هم‌نیاز را با وضعیت برمی‌گرداند', () => {
    const target: Course = { ...course('x'), prerequisites: ['c1', 'c2'], corequisites: ['c5'] };
    const checks = checkCourseRequirements(target, [...courses, target], ['c1'], ['c2']);
    expect(checks).toHaveLength(3);
    expect(checks.find((check) => check.courseId === 'c1')?.status).toBe('passed');
    expect(checks.find((check) => check.courseId === 'c2')?.status).toBe('in-progress');
    expect(checks.find((check) => check.courseId === 'c5')?.status).toBe('missing');
    expect(hasBlockingRequirement(checks)).toBe(true);
  });

  it('پیش‌نیازهای تأمین‌شده هشدار مسدودکننده نمی‌سازند', () => {
    const checks = checkCourseRequirements(courses[2], courses, ['c1', 'c2']);
    expect(checks).toHaveLength(1);
    expect(hasBlockingRequirement(checks)).toBe(false);
  });
});

describe('eligibleCourses', () => {
  it('فقط دروسی را برمی‌گرداند که پیش‌نیازشان تأمین شده', () => {
    const result = eligibleCourses(courses, ['c1'], []).map((item) => item.id);
    expect(result).toContain('c2');
    expect(result).toContain('c5');
    expect(result).not.toContain('c1');
    expect(result).not.toContain('c3');
  });

  it('در گزینه پیش‌فرض درس در حال اخذ را حذف می‌کند', () => {
    expect(eligibleCourses(courses, ['c1'], ['c2']).map((item) => item.id)).not.toContain('c2');
    expect(
      eligibleCourses(courses, ['c1'], ['c2'], { includeCurrent: true }).map((item) => item.id),
    ).toContain('c2');
  });
});

describe('suggestNextTerm', () => {
  it('دروس کلیدی زنجیره را در اولویت قرار می‌دهد', () => {
    const suggestions = suggestNextTerm(courses, ['c1'], []);
    expect(suggestions[0].id).toBe('c2');
    expect(suggestions.map((item) => item.id)).not.toContain('c1');
  });

  it('تعداد پیشنهادها را محدود می‌کند', () => {
    expect(suggestNextTerm(courses, ['c1'], [], 1)).toHaveLength(1);
  });
});
