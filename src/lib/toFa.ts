/* ==========================================================================
   ابزارهای نمایش فارسی — اعداد، زمان، واحد و برچسب‌ها
   ========================================================================== */

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** تبدیل ارقام لاتین به فارسی */
export function toFa(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** تبدیل ارقام فارسی/عربی به لاتین (برای ورودی فرم‌ها) */
export function toEn(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

/** عدد با جداکننده هزارگان و ارقام فارسی */
export function faNum(value: number, latin = false): string {
  const formatted = new Intl.NumberFormat('en-US').format(value);
  return latin ? formatted : toFa(formatted).replace(/,/g, '٬');
}

/** عدد اعشاری فارسی (معدل و مانند آن) */
export function faDecimal(value: number, digits = 2): string {
  const fixed = value.toFixed(digits);
  const trimmed = fixed.includes('.') ? fixed.replace(/0+$/, '').replace(/\.$/, '') : fixed;
  return toFa(trimmed).replace(/\./g, '٫');
}

/** دقیقه از نیمه‌شب → «۸:۰۰» */
export function minutesToTime(minutes: number, latin = false): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const text = `${h}:${String(m).padStart(2, '0')}`;
  return latin ? text : toFa(text);
}

/** بازه زمانی «۸:۰۰ – ۱۰:۰۰» */
export function timeRange(start: number, end: number, latin = false): string {
  return `${minutesToTime(start, latin)} – ${minutesToTime(end, latin)}`;
}

/** «۱۰۰۰» → «۱:۰۰» (ساعت و دقیقه) */
export function durationLabel(minutes: number): string {
  if (minutes <= 0) return '۰ دقیقه';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${toFa(h)} ساعت و ${toFa(m)} دقیقه`;
  if (h) return `${toFa(h)} ساعت`;
  return `${toFa(m)} دقیقه`;
}

/** نمایش واحد با برچسب فارسی */
export function unitsLabel(units: number): string {
  return `${toFa(units)} واحد`;
}

/** نمایش روز هفته از شماره */
export function dayLabel(day: number): string {
  const names = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  return names[day] ?? '—';
}

/** تبدیل «۱۲.۵» عدد انگلیسی از ورودی کاربر */
export function parseNumber(input: string): number {
  const normalized = toEn(input).replace(/[^\d.-]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** زمان ورودی «8:00» → دقیقه */
export function parseTime(input: string): number | null {
  const normalized = toEn(input).trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(normalized);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

/** درصد با علامت ٪ */
export function faPercent(value: number): string {
  return `${toFa(Math.round(value))}٪`;
}

/** خلاصه‌سازی متن طولانی */
export function truncate(text: string, length = 90): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trimEnd()}…`;
}

/** نشانه‌گذاری ساده برای متن‌های چندخطی */
export function firstLine(text: string): string {
  return text.split('\n')[0] ?? '';
}
