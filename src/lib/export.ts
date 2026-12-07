/* ==========================================================================
   خروجی‌ها: Excel (CSV سازگار)، چاپ/PDF، تصویر برنامه هفتگی
   هیچ کتابخانه خارجی برای خروجی استفاده نمی‌شود.
   ========================================================================== */

import { DAY_NAMES, PARITY_LABELS, type Course, type Offering, type Selection } from './types';
import { courseUnits, sessionsSummary } from './courses';
import { minutesToTime } from './toFa';
import { toJalali } from './jalali';

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function csvRow(cells: (string | number)[]): string {
  return cells.map(csvCell).join(',');
}

export function timestampSuffix(): string {
  const { year, month, day } = toJalali(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    new Date().getDate(),
  );
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export interface ScheduleExportInput {
  termLabel: string;
  studentName: string;
  items: Selection[];
  courses: Course[];
  offerings: Offering[];
}

/** خروجی Excel — برنامه هفتگی + فهرست کامل کدهای ارائه */
export function buildScheduleCsv(input: ScheduleExportInput): string {
  const { termLabel, studentName, items, courses, offerings } = input;
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const rows: string[] = [];
  const BOM = '\uFEFF';

  rows.push(csvRow(['برنامه هفتگی هم‌درس']));
  rows.push(csvRow(['ترم', termLabel, 'دانشجو', studentName]));
  rows.push(csvRow(['تاریخ خروجی', timestampSuffix()]));
  rows.push('');

  const totalUnits = items.reduce((sum, i) => sum + courseUnits(courseById.get(i.courseId) ?? ({ theoryUnits: 0, practicalUnits: 0 } as Course)), 0);
  rows.push(csvRow(['تعداد دروس', items.length, 'مجموع واحد', totalUnits]));
  rows.push('');
  rows.push(csvRow(['روز', 'ساعت', 'نام درس', 'کد درس', 'کد ارائه', 'گروه', 'استاد', 'مکان', 'الگوی هفته']));

  const scheduleRows: { day: number; start: number; line: (string | number)[] }[] = [];
  for (const item of items) {
    const offering = offerings.find((o) => o.id === item.offeringId);
    const course = courseById.get(item.courseId);
    if (!offering || !course) continue;
    for (const session of offering.sessions) {
      scheduleRows.push({
        day: session.day,
        start: session.start,
        line: [
          DAY_NAMES[session.day],
          `${minutesToTime(session.start, true)}-${minutesToTime(session.end, true)}`,
          course.name,
          course.code,
          offering.code,
          offering.group,
          offering.professor,
          session.location ?? offering.location,
          PARITY_LABELS[session.parity],
        ],
      });
    }
  }
  scheduleRows
    .sort((a, b) => a.day - b.day || a.start - b.start)
    .forEach((row) => rows.push(csvRow(row.line)));

  rows.push('');
  rows.push(csvRow(['فهرست کدهای ارائه برای انتخاب واحد']));
  rows.push(
    csvRow(['ردیف', 'کد درس', 'نام درس', 'کد ارائه', 'گروه', 'استاد', 'روز و ساعت', 'ظرفیت', 'ثبت‌نام', 'مکان']),
  );
  items.forEach((item, index) => {
    const offering = offerings.find((o) => o.id === item.offeringId);
    const course = courseById.get(item.courseId);
    if (!offering || !course) return;
    rows.push(
      csvRow([
        index + 1,
        course.code,
        course.name,
        offering.code,
        offering.group,
        offering.professor,
        sessionsSummary(offering.sessions, 'odd'),
        offering.capacity,
        offering.enrolled,
        offering.location,
      ]),
    );
  });

  const backups = items.flatMap((item) =>
    item.backupOfferingIds.map((id) => ({ id, courseId: item.courseId })),
  );
  if (backups.length) {
    rows.push('');
    rows.push(csvRow(['گروه‌های پشتیبان']));
    rows.push(csvRow(['کد درس', 'نام درس', 'کد ارائه', 'گروه', 'استاد', 'روز و ساعت']));
    backups.forEach((backup) => {
      const offering = offerings.find((o) => o.id === backup.id);
      const course = courseById.get(backup.courseId);
      if (!offering || !course) return;
      rows.push(
        csvRow([
          course.code,
          course.name,
          offering.code,
          offering.group,
          offering.professor,
          sessionsSummary(offering.sessions, 'odd'),
        ]),
      );
    });
  }

  return BOM + rows.join('\r\n');
}

export function exportScheduleCsv(input: ScheduleExportInput): void {
  download(`hamdars-schedule-${timestampSuffix()}.csv`, buildScheduleCsv(input), 'text/csv;charset=utf-8');
}

export function exportJsonFile(filename: string, data: unknown): void {
  download(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
}

export function printSchedule(): void {
  window.print();
}

/** ساخت تصویر SVG از برنامه هفتگی و دانلود به‌صورت PNG */
export interface SvgScheduleInput {
  title: string;
  subtitle: string;
  items: { day: number; start: number; end: number; title: string; code: string; professor: string; color: number }[];
}

const SVG_COLORS = [
  ['#E7EFFC', '#1558C0'],
  ['#E6F6EC', '#1F7A48'],
  ['#F0EAFD', '#6435C4'],
  ['#FDF1DA', '#8A5300'],
  ['#FCE7ED', '#B3244B'],
  ['#E2F4F3', '#0D6B67'],
  ['#E9EBFB', '#3A4CA8'],
  ['#F6EFE2', '#7A5A16'],
];

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildScheduleSvg(input: SvgScheduleInput): string {
  const width = 1180;
  const headerHeight = 150;
  const days = DAY_NAMES.slice(0, 6);
  const slots = [
    [8, 10],
    [10, 12],
    [12, 14],
    [14, 16],
    [16, 18],
  ];
  const timeColWidth = 110;
  const tableWidth = width - 80;
  const colWidth = (tableWidth - timeColWidth) / 6;
  const rowHeight = 92;
  const tableTop = headerHeight + 70;
  const height = tableTop + rowHeight * slots.length + 70;

  const parts: string[] = [];
  parts.push(
    `<rect width="${width}" height="${height}" fill="#F3F7FD"/>`,
    `<rect x="0" y="0" width="${width}" height="${headerHeight}" fill="#1558C0"/>`,
    `<text x="${width - 40}" y="66" text-anchor="end" font-family="Vazirmatn, Tahoma, sans-serif" font-size="34" font-weight="800" fill="#FFFFFF">${escapeXml(input.title)}</text>`,
    `<text x="${width - 40}" y="112" text-anchor="end" font-family="Vazirmatn, Tahoma, sans-serif" font-size="20" fill="#D6E4FA">${escapeXml(input.subtitle)}</text>`,
    `<text x="40" y="112" text-anchor="start" font-family="Vazirmatn, Tahoma, sans-serif" font-size="22" font-weight="700" fill="#FFFFFF">هم‌درس</text>`,
  );

  // جدول
  const tableX = 40;
  parts.push(
    `<rect x="${tableX}" y="${tableTop}" width="${tableWidth}" height="${rowHeight * slots.length + 54}" rx="18" fill="#FFFFFF" stroke="#DCE6F5"/>`,
  );

  // سرستون روزها (راست‌ترین ستون: شنبه)
  days.forEach((day, index) => {
    const x = tableX + timeColWidth + (days.length - 1 - index) * colWidth;
    parts.push(
      `<rect x="${x}" y="${tableTop}" width="${colWidth}" height="54" fill="#EEF4FD"/>`,
      `<text x="${x + colWidth / 2}" y="${tableTop + 34}" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="19" font-weight="700" fill="#0F2A4D">${escapeXml(day)}</text>`,
    );
  });

  slots.forEach((slot, rowIndex) => {
    const y = tableTop + 54 + rowIndex * rowHeight;
    parts.push(
      `<rect x="${tableX + timeColWidth}" y="${y}" width="${tableWidth - timeColWidth}" height="${rowHeight}" fill="${rowIndex % 2 === 0 ? '#FBFDFF' : '#F6FAFF'}" stroke="#EDF3FB"/>`,
      `<text x="${tableX + 20}" y="${y + rowHeight / 2 + 2}" text-anchor="start" font-family="Vazirmatn, Tahoma, sans-serif" font-size="17" fill="#5B6B85">${slot[0]}:00 - ${slot[1]}:00</text>`,
    );
  });

  for (const item of input.items) {
    const dayIndex = item.day;
    if (dayIndex < 0 || dayIndex > 5) continue;
    const slotIndex = Math.floor((item.start - 8 * 60) / 120);
    if (slotIndex < 0 || slotIndex >= slots.length) continue;
    const x = tableX + timeColWidth + (days.length - 1 - dayIndex) * colWidth + 6;
    const y = tableTop + 54 + slotIndex * rowHeight + 8;
    const colors = SVG_COLORS[(item.color - 1) % 8];
    const boxWidth = colWidth - 12;
    const boxHeight = rowHeight - 16;
    parts.push(
      `<rect x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="12" fill="${colors[0]}" stroke="${colors[1]}" stroke-opacity="0.35"/>`,
      `<rect x="${x + boxWidth - 6}" y="${y}" width="6" height="${boxHeight}" rx="3" fill="${colors[1]}"/>`,
      `<text x="${x + boxWidth - 16}" y="${y + 26}" text-anchor="end" font-family="Vazirmatn, Tahoma, sans-serif" font-size="15" font-weight="700" fill="${colors[1]}">${escapeXml(item.title.slice(0, 26))}</text>`,
      `<text x="${x + boxWidth - 16}" y="${y + 48}" text-anchor="end" font-family="Vazirmatn, Tahoma, sans-serif" font-size="13" fill="${colors[1]}" opacity="0.85">کد ${escapeXml(item.code)}</text>`,
      `<text x="${x + boxWidth - 16}" y="${y + 66}" text-anchor="end" font-family="Vazirmatn, Tahoma, sans-serif" font-size="12" fill="${colors[1]}" opacity="0.8">${escapeXml(item.professor)}</text>`,
    );
  }

  parts.push(
    `<text x="${width - 40}" y="${height - 26}" text-anchor="end" font-family="Vazirmatn, Tahoma, sans-serif" font-size="14" fill="#8494AB">ساخته‌شده با هم‌درس — دستیار هوشمند انتخاب واحد</text>`,
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" direction="rtl">${parts.join('')}</svg>`;
}

export async function exportScheduleImage(input: SvgScheduleInput): Promise<void> {
  const svg = buildScheduleSvg(input);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('خطا در ساخت تصویر'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = image.width * 2;
    canvas.height = image.height * 2;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas پشتیبانی نمی‌شود');
    context.scale(2, 2);
    context.fillStyle = '#F3F7FD';
    context.fillRect(0, 0, image.width, image.height);
    context.drawImage(image, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `hamdars-schedule-${timestampSuffix()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** تولید قالب CSV برای ورود گروهی ارائه‌ها */
export function offeringImportTemplate(): string {
  const rows = [
    csvRow(['کد درس', 'کد ارائه', 'گروه', 'استاد', 'ترم', 'ظرفیت', 'ثبت‌نام', 'روز', 'ساعت شروع', 'ساعت پایان', 'مکان']),
    csvRow(['1041', '10414', '4', 'دکتر حسینی', '1403-2', '30', '0', '1', '16:00', '18:00', 'کلاس ۲۱۰']),
  ];
  return '\uFEFF' + rows.join('\r\n');
}

export { download, csvRow };
