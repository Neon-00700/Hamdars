import { describe, expect, it } from 'vitest';
import { formatJalaliLong, fromISODate, toGregorian, toJalali } from './jalali';

describe('تبدیل تاریخ شمسی و میلادی', () => {
  it('اول فروردین هر سال را درست تبدیل می‌کند', () => {
    expect(toJalali(2024, 3, 20)).toEqual({ year: 1403, month: 1, day: 1 });
    expect(toJalali(2023, 3, 21)).toEqual({ year: 1402, month: 1, day: 1 });
    expect(toJalali(2025, 3, 21)).toEqual({ year: 1404, month: 1, day: 1 });
  });

  it('تاریخ‌های میانی سال را درست تبدیل می‌کند', () => {
    expect(toJalali(2024, 12, 31)).toEqual({ year: 1403, month: 10, day: 11 });
    // ۱۴۰۳ سال کبیسه است: ۳۰ اسفند ۱۴۰۳ برابر ۲۰ مارس ۲۰۲۵
    expect(toJalali(2025, 3, 20)).toEqual({ year: 1403, month: 12, day: 30 });
  });

  it('تبدیل معکوس درست است', () => {
    const gregorian = toGregorian(1403, 1, 1);
    expect(gregorian.year).toBe(2024);
    expect(gregorian.month).toBe(3);
    expect(gregorian.day).toBe(20);
  });

  it('تبدیل رفت و برگشت برای یک سال کامل پایدار است', () => {
    for (let month = 1; month <= 12; month += 1) {
      for (let day = 1; day <= 28; day += 7) {
        const gregorian = toGregorian(1403, month, day);
        const back = toJalali(gregorian.year, gregorian.month, gregorian.day);
        expect(back).toEqual({ year: 1403, month, day });
      }
    }
  });

  it('قالب‌بندی فارسی و نام ماه درست است', () => {
    expect(formatJalaliLong('2024-12-01T08:00:00.000Z')).toContain('آذر');
    expect(fromISODate('2024-03-20T12:00:00.000Z').year).toBeGreaterThan(1400);
  });
});
