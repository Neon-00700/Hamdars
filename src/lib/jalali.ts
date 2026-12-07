/* ==========================================================================
   تبدیل تاریخ میلادی و شمسی + قالب‌بندی فارسی
   ========================================================================== */

import { toFa } from './toFa';

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

const div = (a: number, b: number) => Math.trunc(a / b);
const mod = (a: number, b: number) => a - Math.floor(a / b) * b;

/* الگوریتم استاندارد جلالی (jalaali-js) — دقیق برای همه سال‌های ۱۱۷۸ تا ۳۱۷۷ */

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

interface JalCal {
  leap: number;
  gy: number;
  march: number;
}

function jalCal(jy: number): JalCal {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) {
    throw new Error(`سال شمسی نامعتبر: ${jy}`);
  }
  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

/** تاریخ میلادی → شماره روز جولیَن */
function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

/** شماره روز جولیَن → تاریخ میلادی */
function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

/** تاریخ شمسی → شماره روز جولیَن */
export function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

/** میلادی → شمسی */
export function toJalali(gy: number, gm: number, gd: number): JalaliDate {
  return d2j(g2d(gy, gm, gd));
}

/** شماره روز جولیَن → شمسی */
function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { year: jy, month: 1 + div(k, 31), day: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { year: jy, month: 7 + div(k, 30), day: mod(k, 30) + 1 };
}

/** شمسی → میلادی */
export function toGregorian(jy: number, jm: number, jd: number): { year: number; month: number; day: number } {
  const { gy, gm, gd } = d2g(j2d(jy, jm, jd));
  return { year: gy, month: gm, day: gd };
}

export function fromISODate(iso: string): JalaliDate {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { year: 1403, month: 1, day: 1 };
  return toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** «۱۴۰۳/۰۹/۱۸» */
export function formatJalali(iso: string): string {
  const { year, month, day } = fromISODate(iso);
  return toFa(`${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`);
}

/** «۱۸ آذر ۱۴۰۳» */
export function formatJalaliLong(iso: string): string {
  const { year, month, day } = fromISODate(iso);
  return `${toFa(day)} ${JALALI_MONTHS[month - 1]} ${toFa(year)}`;
}

/** «۱۸ آذر — ۱۴:۲۰» */
export function formatJalaliTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${formatJalaliLong(iso)} — ${toFa(`${hh}:${mm}`)}`;
}

/** فاصله زمانی نسبی: «۵ دقیقه پیش» */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diff = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));
  if (diff < 60) return 'همین حالا';
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} دقیقه پیش`;
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} ساعت پیش`;
  if (diff < 86400 * 7) return `${toFa(Math.floor(diff / 86400))} روز پیش`;
  return formatJalaliLong(iso);
}

/** ترم جاری به شکل رشته شمسی */
export function currentJalaliYear(): number {
  return fromISODate(new Date().toISOString()).year;
}
