/* ==========================================================================
   ورود گروهی ارائه‌ها از فایل Excel/CSV
   ستون‌ها: کد درس، کد ارائه، گروه، استاد، ترم، ظرفیت، ثبت‌نام، روز،
            ساعت شروع، ساعت پایان، مکان
   اگر یک کد ارائه در چند ردیف تکرار شود، جلسه‌های آن تجمیع می‌شوند.
   ========================================================================== */

import type { Course, Offering, Parity, Session } from './types';
import { DAY_NAMES } from './types';
import { toEn, parseTime, toFa } from './toFa';

export interface OfferingImportError {
  line: number;
  message: string;
}

export interface OfferingImportResult {
  valid: Offering[];
  errors: OfferingImportError[];
}

function splitLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (const char of line) {
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === ',' && !quoted) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}

function parseDay(value: string): number | null {
  const clean = value.trim();
  const normal = toEn(clean);
  const numeric = Number(normal);
  if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 6) return numeric;
  const index = DAY_NAMES.findIndex((day) => day === clean);
  return index >= 0 ? index : null;
}

export function parseOfferingsCsv(
  text: string,
  options: {
    courses: Course[];
    existingOfferings: Offering[];
    defaultTermId: string;
  },
): OfferingImportResult {
  const { courses, existingOfferings, defaultTermId } = options;
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const errors: OfferingImportError[] = [];
  const merged = new Map<string, Offering>();
  const existingCodes = new Set(existingOfferings.map((offering) => offering.code));

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const cells = splitLine(line);
    if (!cells.length) return;
    if (cells[0].includes('کد درس') || cells[0].toLowerCase() === 'course') return; // سرستون

    if (cells.length < 9) {
      errors.push({
        line: lineNumber,
        message: `تعداد ستون‌ها کافی نیست (${toFa(cells.length)} ستون). ۱۱ ستون لازم است.`,
      });
      return;
    }

    const [courseCode, offeringCode, groupRaw, professor, termRaw, capacityRaw, enrolledRaw, dayRaw, startRaw, endRaw, locationRaw] = cells;
    const course = courses.find((item) => item.code === courseCode.trim());
    if (!course) {
      errors.push({ line: lineNumber, message: `کد درس «${courseCode}» در بانک دروس وجود ندارد.` });
      return;
    }

    if (!/^\d{3,8}$/.test(offeringCode.trim())) {
      errors.push({ line: lineNumber, message: 'کد ارائه باید فقط رقم و بین ۳ تا ۸ رقم باشد.' });
      return;
    }

    const group = Number(toEn(groupRaw));
    if (!Number.isInteger(group) || group < 1 || group > 99) {
      errors.push({ line: lineNumber, message: 'شماره گروه باید عددی بین ۱ تا ۹۹ باشد.' });
      return;
    }

    if (!professor.trim()) {
      errors.push({ line: lineNumber, message: 'نام استاد وارد نشده است.' });
      return;
    }

    const capacity = Number(toEn(capacityRaw || '0'));
    const enrolled = Number(toEn(enrolledRaw || '0'));
    if (!Number.isFinite(capacity) || capacity < 0) {
      errors.push({ line: lineNumber, message: 'ظرفیت باید عددی مثبت باشد.' });
      return;
    }
    if (!Number.isFinite(enrolled) || enrolled < 0) {
      errors.push({ line: lineNumber, message: 'تعداد ثبت‌نام باید عددی مثبت باشد.' });
      return;
    }
    if (enrolled > capacity) {
      errors.push({ line: lineNumber, message: 'تعداد ثبت‌نام از ظرفیت بیشتر است.' });
      return;
    }

    const day = parseDay(dayRaw);
    if (day === null) {
      errors.push({
        line: lineNumber,
        message: `روز «${dayRaw}» معتبر نیست. مقادیر مجاز: ${DAY_NAMES.slice(0, 6).join('، ')}.`,
      });
      return;
    }

    const start = parseTime(startRaw);
    const end = parseTime(endRaw);
    if (start === null || end === null) {
      errors.push({ line: lineNumber, message: 'ساعت شروع یا پایان معتبر نیست. قالب درست: 8:00' });
      return;
    }
    if (start >= end) {
      errors.push({ line: lineNumber, message: 'ساعت شروع باید قبل از ساعت پایان باشد.' });
      return;
    }

    const termId = (termRaw || '').trim() || defaultTermId;
    const parity: Parity = /فرد/.test(locationRaw ?? '') ? 'odd' : /زوج/.test(locationRaw ?? '') ? 'even' : 'all';
    const session: Session = { day, start, end, parity, location: locationRaw?.trim() || undefined };

    const key = offeringCode.trim();
    const existing = merged.get(key);
    if (existing) {
      const hasSession = existing.sessions.some(
        (item) => item.day === session.day && item.start === session.start && item.end === session.end,
      );
      if (!hasSession) existing.sessions.push(session);
      return;
    }

    if (existingCodes.has(key)) {
      errors.push({ line: lineNumber, message: `کد ارائه ${key} قبلاً ثبت شده است.` });
      return;
    }

    merged.set(key, {
      id: `o-${key}`,
      courseId: course.id,
      code: key,
      group,
      professor: professor.trim(),
      termId,
      capacity: capacity || 30,
      enrolled,
      sessions: [session],
      location: locationRaw?.trim() || '—',
      active: true,
    });
  });

  return { valid: [...merged.values()], errors };
}
