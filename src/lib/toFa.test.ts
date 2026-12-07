import { describe, expect, it } from 'vitest';
import {
  durationLabel,
  faDecimal,
  faNum,
  minutesToTime,
  parseTime,
  timeRange,
  toEn,
  toFa,
  unitsLabel,
} from './toFa';

describe('ارقام فارسی', () => {
  it('ارقام لاتین را فارسی می‌کند', () => {
    expect(toFa('1234')).toBe('۱۲۳۴');
    expect(toFa(42)).toBe('۴۲');
  });

  it('ارقام فارسی و عربی را لاتین می‌کند', () => {
    expect(toEn('۱۲۳۴')).toBe('1234');
    expect(toEn('٤٥٦')).toBe('456');
  });

  it('عدد را با جداکننده هزارگان نمایش می‌دهد', () => {
    expect(faNum(2487)).toBe('۲٬۴۸۷');
    expect(faNum(2487, true)).toBe('2,487');
  });

  it('اعشار را به فارسی و بدون صفر اضافه نمایش می‌دهد', () => {
    expect(faDecimal(17.25)).toBe('۱۷٫۲۵');
    expect(faDecimal(17.5, 1)).toBe('۱۷٫۵');
  });
});

describe('زمان', () => {
  it('دقیقه را به ساعت و دقیقه تبدیل می‌کند', () => {
    expect(minutesToTime(480)).toBe('۸:۰۰');
    expect(minutesToTime(8 * 60 + 30)).toBe('۸:۳۰');
    expect(minutesToTime(480, true)).toBe('8:00');
  });

  it('بازه زمانی را نمایش می‌دهد', () => {
    expect(timeRange(480, 600)).toBe('۸:۰۰ – ۱۰:۰۰');
  });

  it('ورودی زمان را به دقیقه تبدیل می‌کند', () => {
    expect(parseTime('8:00')).toBe(480);
    expect(parseTime('۰۸:۳۰')).toBe(510);
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('abc')).toBeNull();
  });

  it('مدت زمان را خوانا نشان می‌دهد', () => {
    expect(durationLabel(90)).toBe('۱ ساعت و ۳۰ دقیقه');
    expect(durationLabel(120)).toBe('۲ ساعت');
    expect(durationLabel(45)).toBe('۴۵ دقیقه');
    expect(unitsLabel(3)).toBe('۳ واحد');
  });
});
