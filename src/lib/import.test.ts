import { describe, expect, it } from 'vitest';
import { parseOfferingsCsv } from './import';
import type { Course } from './types';

const courses: Course[] = [
  {
    id: 'c1041',
    majorId: 'm',
    code: '1041',
    name: 'پایگاه داده',
    theoryUnits: 3,
    practicalUnits: 0,
    kind: 'specialized',
    prerequisites: [],
    corequisites: [],
    colorIndex: 1,
    active: true,
  },
];

const options = { courses, existingOfferings: [], defaultTermId: '1403-2' };

describe('ورود گروهی ارائه‌ها از CSV', () => {
  it('ردیف معتبر را می‌پذیرد', () => {
    const result = parseOfferingsCsv(
      '1041,10414,4,دکتر حسینی,1403-2,30,12,یکشنبه,16:00,18:00,کلاس ۲۱۰',
      options,
    );
    expect(result.errors).toHaveLength(0);
    expect(result.valid).toHaveLength(1);
    expect(result.valid[0].code).toBe('10414');
    expect(result.valid[0].sessions[0].day).toBe(1);
    expect(result.valid[0].sessions[0].start).toBe(16 * 60);
  });

  it('سرستون را نادیده می‌گیرد', () => {
    const result = parseOfferingsCsv(
      'کد درس,کد ارائه,گروه,استاد,ترم,ظرفیت,ثبت‌نام,روز,ساعت شروع,ساعت پایان,مکان\n1041,10414,4,دکتر حسینی,1403-2,30,12,شنبه,16:00,18:00,کلاس ۲۱۰',
      options,
    );
    expect(result.valid).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
  });

  it('خطاهای هر ردیف را با شماره خط برمی‌گرداند', () => {
    const result = parseOfferingsCsv(
      [
        '9999,99991,1,استاد,1403-2,30,0,شنبه,8:00,10:00,کلاس',
        '1041,10414,4,دکتر حسینی,1403-2,10,20,شنبه,8:00,10:00,کلاس',
        '1041,10415,5,دکتر حسینی,1403-2,30,0,روز اشتباه,8:00,10:00,کلاس',
        '1041,10416,6,دکتر حسینی,1403-2,30,0,شنبه,10:00,8:00,کلاس',
      ].join('\n'),
      options,
    );
    expect(result.valid).toHaveLength(0);
    expect(result.errors).toHaveLength(4);
    expect(result.errors[0].line).toBe(1);
    expect(result.errors.map((error) => error.message).join(' ')).toContain('ظرفیت');
    expect(result.errors.map((error) => error.message).join(' ')).toContain('روز');
  });

  it('ردیف‌های هم‌کد ارائه را به جلسات یک ارائه تجمیع می‌کند', () => {
    const result = parseOfferingsCsv(
      [
        '1041,10414,4,دکتر حسینی,1403-2,30,0,شنبه,8:00,10:00,کلاس ۱',
        '1041,10414,4,دکتر حسینی,1403-2,30,0,دوشنبه,10:00,12:00,کلاس ۲',
      ].join('\n'),
      options,
    );
    expect(result.valid).toHaveLength(1);
    expect(result.valid[0].sessions).toHaveLength(2);
  });

  it('کد ارائه تکراری را رد می‌کند', () => {
    const result = parseOfferingsCsv('1041,10414,4,دکتر حسینی,1403-2,30,0,شنبه,8:00,10:00,کلاس', {
      ...options,
      existingOfferings: [
        {
          id: 'o-10414',
          courseId: 'c1041',
          code: '10414',
          group: 4,
          professor: 'دکتر حسینی',
          termId: '1403-2',
          capacity: 30,
          enrolled: 0,
          sessions: [],
          location: 'کلاس',
          active: true,
        },
      ],
    });
    expect(result.valid).toHaveLength(0);
    expect(result.errors[0].message).toContain('قبلاً ثبت');
  });
});
