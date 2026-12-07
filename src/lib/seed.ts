/* ==========================================================================
   داده نمونه هم‌درس
   همه این داده‌ها موقت و قابل جایگزینی هستند: مدیر می‌تواند رشته، درس و
   ارائه را از پنل مدیریت ویرایش یا حذف کند و داده واقعی دانشگاه را وارد کند.
   ========================================================================== */

import type {
  Course,
  Curriculum,
  Database,
  Major,
  Offering,
  PersonalChart,
  SavedPlan,
  Selection,
  Session,
  Term,
  Ticket,
  User,
} from './types';

const now = () => new Date();
const minutesAgo = (minutes: number) => new Date(now().getTime() - minutes * 60_000).toISOString();
const daysAgo = (days: number) => minutesAgo(days * 24 * 60);

const TERM = '1403-2';

export const majors: Major[] = [
  {
    id: 'm-comp',
    name: 'مهندسی کامپیوتر',
    faculty: 'دانشکده مهندسی',
    orientations: ['نرم‌افزار', 'هوش مصنوعی', 'فناوری اطلاعات', 'امنیت اطلاعات'],
    entryYears: [1400, 1401, 1402, 1403],
    description: 'گرایش نرم‌افزار با تمرکز بر مهندسی سیستم‌های نرم‌افزاری و داده',
  },
  {
    id: 'm-cs',
    name: 'علوم کامپیوتر',
    faculty: 'دانشکده علوم ریاضی',
    orientations: ['علم داده', 'هوش مصنوعی'],
    entryYears: [1401, 1402, 1403],
    description: 'گرایش علم داده با تمرکز بر تحلیل داده و یادگیری ماشین',
  },
  {
    id: 'm-elec',
    name: 'مهندسی برق',
    faculty: 'دانشکده مهندسی',
    orientations: ['الکترونیک', 'قدرت', 'کنترل و ابزار دقیق'],
    entryYears: [1401, 1402, 1403],
  },
  {
    id: 'm-civil',
    name: 'مهندسی عمران',
    faculty: 'دانشکده مهندسی',
    orientations: ['سازه', 'آب و محیط زیست'],
    entryYears: [1402, 1403],
  },
  {
    id: 'm-ind',
    name: 'مهندسی صنایع',
    faculty: 'دانشکده مهندسی',
    orientations: ['تولید صنعتی', 'سیستم‌های سلامت'],
    entryYears: [1402, 1403],
  },
];

export const terms: Term[] = [
  { id: '1403-2', label: '۱۴۰۳-۲ (نیمسال دوم)', startDate: '2025-02-01', endDate: '2025-06-20', active: true },
  { id: '1403-1', label: '۱۴۰۳-۱ (نیمسال اول)', startDate: '2024-09-21', endDate: '2025-01-25', active: false },
  { id: '1402-2', label: '۱۴۰۲-۲ (نیمسال دوم)', startDate: '2024-02-01', endDate: '2024-06-20', active: false },
];

type SeedCourse = {
  id: string;
  majorId: string;
  code: string;
  name: string;
  theory: number;
  practical: number;
  kind: Course['kind'];
  prerequisites?: string[];
  corequisites?: string[];
  color: number;
};

const seedCourses: SeedCourse[] = [
  // -------------------------- دروس عمومی --------------------------
  { id: 'c2111', majorId: '*', code: '2111', name: 'فارسی عمومی', theory: 2, practical: 0, kind: 'general', color: 8 },
  { id: 'c2112', majorId: '*', code: '2112', name: 'زبان انگلیسی عمومی', theory: 3, practical: 0, kind: 'general', color: 8 },
  { id: 'c2113', majorId: '*', code: '2113', name: 'اندیشه اسلامی ۱', theory: 2, practical: 0, kind: 'general', color: 8 },
  { id: 'c2114', majorId: '*', code: '2114', name: 'دانش خانواده و جمعیت', theory: 2, practical: 0, kind: 'general', color: 8 },
  { id: 'c2115', majorId: '*', code: '2115', name: 'تربیت بدنی ۱', theory: 1, practical: 0, kind: 'general', color: 8 },
  { id: 'c2116', majorId: '*', code: '2116', name: 'اخلاق کاربردی', theory: 2, practical: 0, kind: 'general', color: 8 },

  // ------------------------ مهندسی کامپیوتر ------------------------
  { id: 'c1011', majorId: 'm-comp', code: '1011', name: 'ریاضی عمومی ۱', theory: 3, practical: 0, kind: 'basic', color: 1 },
  { id: 'c1012', majorId: 'm-comp', code: '1012', name: 'ریاضی عمومی ۲', theory: 3, practical: 0, kind: 'basic', prerequisites: ['c1011'], color: 2 },
  { id: 'c1013', majorId: 'm-comp', code: '1013', name: 'فیزیک ۱', theory: 3, practical: 0, kind: 'basic', color: 3 },
  { id: 'c1015', majorId: 'm-comp', code: '1015', name: 'ریاضیات گسسته', theory: 3, practical: 0, kind: 'basic', color: 4 },
  { id: 'c1016', majorId: 'm-comp', code: '1016', name: 'آمار و احتمال مهندسی', theory: 3, practical: 0, kind: 'basic', prerequisites: ['c1011'], color: 5 },
  { id: 'c1021', majorId: 'm-comp', code: '1021', name: 'مبانی کامپیوتر و برنامه‌سازی', theory: 3, practical: 0, kind: 'core', color: 6 },
  { id: 'c1022', majorId: 'm-comp', code: '1022', name: 'برنامه‌نویسی پیشرفته', theory: 3, practical: 0, kind: 'core', prerequisites: ['c1021'], color: 7 },
  { id: 'c1023', majorId: 'm-comp', code: '1023', name: 'ساختمان داده‌ها', theory: 3, practical: 0, kind: 'core', prerequisites: ['c1022'], color: 2 },
  { id: 'c1024', majorId: 'm-comp', code: '1024', name: 'مدارهای منطقی', theory: 3, practical: 0, kind: 'core', color: 1 },
  { id: 'c1025', majorId: 'm-comp', code: '1025', name: 'طراحی الگوریتم‌ها', theory: 3, practical: 0, kind: 'core', prerequisites: ['c1023'], color: 3 },
  { id: 'c1026', majorId: 'm-comp', code: '1026', name: 'معماری کامپیوتر', theory: 3, practical: 0, kind: 'core', prerequisites: ['c1024'], color: 4 },
  { id: 'c1027', majorId: 'm-comp', code: '1027', name: 'نظریه زبان‌ها و ماشین‌ها', theory: 3, practical: 0, kind: 'core', prerequisites: ['c1015'], color: 5 },
  { id: 'c1041', majorId: 'm-comp', code: '1041', name: 'پایگاه داده', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1022'], color: 6 },
  { id: 'c1042', majorId: 'm-comp', code: '1042', name: 'مهندسی نرم‌افزار', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1022'], color: 7 },
  { id: 'c1043', majorId: 'm-comp', code: '1043', name: 'سیستم‌عامل', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1023'], color: 1 },
  { id: 'c1044', majorId: 'm-comp', code: '1044', name: 'شبکه‌های کامپیوتری', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1022'], color: 2 },
  { id: 'c1045', majorId: 'm-comp', code: '1045', name: 'هوش مصنوعی', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1025'], color: 3 },
  { id: 'c1046', majorId: 'm-comp', code: '1046', name: 'یادگیری ماشین', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1045'], color: 4 },
  { id: 'c1048', majorId: 'm-comp', code: '1048', name: 'امنیت اطلاعات', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1044'], color: 5 },
  { id: 'c1050', majorId: 'm-comp', code: '1050', name: 'مهندسی وب', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['c1041'], color: 6 },
  { id: 'c1051', majorId: 'm-comp', code: '1051', name: 'آزمایشگاه پایگاه داده', theory: 0, practical: 1, kind: 'specialized', prerequisites: ['c1041'], color: 7 },
  { id: 'c1055', majorId: 'm-comp', code: '1055', name: 'پروژه پایانی', theory: 2, practical: 0, kind: 'specialized', prerequisites: ['c1042'], color: 8 },

  // ------------------------- علوم کامپیوتر -------------------------
  { id: 's2011', majorId: 'm-cs', code: '2011', name: 'مبانی برنامه‌سازی', theory: 3, practical: 0, kind: 'core', color: 1 },
  { id: 's2012', majorId: 'm-cs', code: '2012', name: 'ساختمان داده‌ها', theory: 3, practical: 0, kind: 'core', prerequisites: ['s2011'], color: 2 },
  { id: 's2013', majorId: 'm-cs', code: '2013', name: 'طراحی و تحلیل الگوریتم‌ها', theory: 3, practical: 0, kind: 'core', prerequisites: ['s2012'], color: 3 },
  { id: 's2014', majorId: 'm-cs', code: '2014', name: 'مبانی احتمال', theory: 3, practical: 0, kind: 'basic', color: 4 },
  { id: 's2015', majorId: 'm-cs', code: '2015', name: 'یادگیری ماشین', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['s2014'], color: 5 },
  { id: 's2016', majorId: 'm-cs', code: '2016', name: 'کاوش داده', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['s2014'], color: 6 },

  // --------------------------- مهندسی برق ---------------------------
  { id: 'e3011', majorId: 'm-elec', code: '3011', name: 'مدارهای الکتریکی ۱', theory: 3, practical: 0, kind: 'basic', color: 1 },
  { id: 'e3012', majorId: 'm-elec', code: '3012', name: 'الکترونیک ۱', theory: 3, practical: 0, kind: 'core', prerequisites: ['e3011'], color: 2 },
  { id: 'e3013', majorId: 'm-elec', code: '3013', name: 'سیگنال‌ها و سیستم‌ها', theory: 3, practical: 0, kind: 'core', color: 3 },
  { id: 'e3014', majorId: 'm-elec', code: '3014', name: 'ماشین‌های الکتریکی ۱', theory: 3, practical: 0, kind: 'specialized', color: 4 },
  { id: 'e3015', majorId: 'm-elec', code: '3015', name: 'کنترل خطی', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['e3013'], color: 5 },

  // -------------------------- مهندسی عمران --------------------------
  { id: 'v4011', majorId: 'm-civil', code: '4011', name: 'استاتیک', theory: 3, practical: 0, kind: 'basic', color: 1 },
  { id: 'v4012', majorId: 'm-civil', code: '4012', name: 'مقاومت مصالح ۱', theory: 3, practical: 0, kind: 'core', prerequisites: ['v4011'], color: 2 },
  { id: 'v4013', majorId: 'm-civil', code: '4013', name: 'تحلیل سازه ۱', theory: 3, practical: 0, kind: 'core', prerequisites: ['v4012'], color: 3 },
  { id: 'v4014', majorId: 'm-civil', code: '4014', name: 'مکانیک سیالات', theory: 3, practical: 0, kind: 'basic', color: 4 },

  // ------------------------- مهندسی صنایع -------------------------
  { id: 'i5011', majorId: 'm-ind', code: '5011', name: 'تحقیق در عملیات ۱', theory: 3, practical: 0, kind: 'core', color: 1 },
  { id: 'i5012', majorId: 'm-ind', code: '5012', name: 'آمار مهندسی', theory: 3, practical: 0, kind: 'basic', color: 2 },
  { id: 'i5013', majorId: 'm-ind', code: '5013', name: 'برنامه‌ریزی تولید', theory: 3, practical: 0, kind: 'specialized', prerequisites: ['i5011'], color: 3 },
  { id: 'i5014', majorId: 'm-ind', code: '5014', name: 'اقتصاد مهندسی', theory: 3, practical: 0, kind: 'specialized', color: 4 },
];

export const courses: Course[] = seedCourses.map((course) => ({
  id: course.id,
  majorId: course.majorId,
  code: course.code,
  name: course.name,
  theoryUnits: course.theory,
  practicalUnits: course.practical,
  kind: course.kind,
  prerequisites: course.prerequisites ?? [],
  corequisites: course.corequisites ?? [],
  colorIndex: course.color,
  active: true,
}));

const professors = [
  'دکتر کریمی',
  'دکتر رضایی',
  'دکتر محمدی',
  'دکتر حسینی',
  'دکتر احمدی',
  'دکتر موسوی',
  'دکتر شریفی',
  'دکتر نوری',
  'دکتر صادقی',
  'دکتر امینی',
  'مهندس کاظمی',
  'دکتر بهرامی',
];

const slots = [8, 10, 12, 14, 16];

/** ارائه‌های دست‌ساز برای درس‌های کلیدی (هماهنگ با طراحی تأییدشده) */
const explicitOfferings: Record<
  string,
  { group: number; day: number; startHour: number; professor: string; capacity?: number; enrolled?: number }[]
> = {
  c1011: [
    { group: 1, day: 0, startHour: 8, professor: 'دکتر کریمی', enrolled: 23 },
    { group: 2, day: 1, startHour: 10, professor: 'دکتر نوری', enrolled: 17 },
    { group: 3, day: 2, startHour: 8, professor: 'دکتر صادقی', enrolled: 30 },
  ],
  c1023: [
    { group: 1, day: 2, startHour: 12, professor: 'دکتر محمدی', enrolled: 20 },
    { group: 2, day: 0, startHour: 10, professor: 'دکتر رضایی', enrolled: 12 },
    { group: 3, day: 3, startHour: 8, professor: 'دکتر شریفی', enrolled: 28 },
  ],
  c1041: [
    { group: 1, day: 4, startHour: 14, professor: 'دکتر حسینی', enrolled: 25 },
    { group: 2, day: 1, startHour: 12, professor: 'دکتر موسوی', enrolled: 9 },
    { group: 3, day: 0, startHour: 14, professor: 'دکتر حسینی', enrolled: 30 },
  ],
  c1042: [
    { group: 1, day: 1, startHour: 8, professor: 'دکتر احمدی', enrolled: 21 },
    { group: 2, day: 3, startHour: 10, professor: 'دکتر کاظمی', enrolled: 16 },
    { group: 3, day: 2, startHour: 16, professor: 'دکتر احمدی', enrolled: 8 },
  ],
  c1044: [
    { group: 1, day: 0, startHour: 16, professor: 'دکتر بهرامی', enrolled: 24 },
    { group: 2, day: 4, startHour: 10, professor: 'دکتر شریفی', enrolled: 19 },
    { group: 3, day: 3, startHour: 14, professor: 'دکتر بهرامی', enrolled: 27 },
  ],
  c1025: [
    { group: 1, day: 4, startHour: 12, professor: 'دکتر محمدی', enrolled: 22 },
    { group: 2, day: 2, startHour: 10, professor: 'دکتر رضایی', enrolled: 14 },
    { group: 3, day: 1, startHour: 14, professor: 'دکتر صادقی', enrolled: 30 },
  ],
};

const session = (day: number, startHour: number): Session => ({
  day,
  start: startHour * 60,
  end: startHour * 60 + 120,
  parity: 'all',
});

function buildOfferings(): Offering[] {
  const result: Offering[] = [];
  const activeCourses = courses;
  activeCourses.forEach((course, index) => {
    const explicit = explicitOfferings[course.id];
    const groups = explicit ?? [
      { group: 1, day: index % 5, startHour: slots[index % 5], professor: professors[index % professors.length] },
      {
        group: 2,
        day: (index + 2) % 5,
        startHour: slots[(index + 1) % 5],
        professor: professors[(index + 4) % professors.length],
      },
      {
        group: 3,
        day: (index + 3) % 5,
        startHour: slots[(index + 2) % 5],
        professor: professors[(index + 7) % professors.length],
      },
    ];

    groups.forEach((group) => {
      const capacity = group.capacity ?? 30;
      const enrolled =
        group.enrolled ??
        Math.min(capacity, 8 + (((index + 1) * 7 + group.group * 5) % 24));
      result.push({
        id: `o-${course.code}-${group.group}`,
        courseId: course.id,
        code: `${course.code}${group.group}`,
        group: group.group,
        professor: group.professor,
        termId: TERM,
        capacity,
        enrolled,
        sessions: [session(group.day, group.startHour)],
        location: `کلاس ${101 + ((index * 3 + group.group * 2) % 18) * 10}`,
        active: true,
      });
    });
  });
  return result;
}

export const offerings: Offering[] = buildOfferings();

// --------------------------------------------------------------------------
// کاربران
// --------------------------------------------------------------------------
export const users: User[] = [
  {
    id: 'u-student',
    name: 'علی رضایی',
    username: 'student',
    email: 'student@hamdars.ir',
    password: '12345678',
    role: 'student',
    active: true,
    studentNo: '401234567',
    majorId: 'm-comp',
    orientation: 'نرم‌افزار',
    entryYear: 1402,
    phone: '09121234567',
    createdAt: daysAgo(420),
  },
  {
    id: 'u-admin',
    name: 'مدیر سامانه',
    username: 'admin',
    email: 'admin@hamdars.ir',
    password: 'qwerty',
    role: 'admin',
    active: true,
    createdAt: daysAgo(600),
  },
  {
    id: 'u-edu',
    name: 'سارا محمدی',
    username: 'edu',
    email: 'edu@hamdars.ir',
    password: '12345678',
    role: 'edu_manager',
    active: true,
    createdAt: daysAgo(320),
  },
  {
    id: 'u-supporter',
    name: 'مهدی حسینی',
    username: 'support',
    email: 'support@hamdars.ir',
    password: '12345678',
    role: 'supporter',
    active: true,
    createdAt: daysAgo(280),
  },
  {
    id: 'u-operator',
    name: 'زهرا احمدی',
    username: 'operator',
    email: 'operator@hamdars.ir',
    password: '12345678',
    role: 'operator',
    active: true,
    createdAt: daysAgo(150),
  },
  {
    id: 'u-student-2',
    name: 'رضا کریمی',
    email: 'reza@hamdars.ir',
    password: '12345678',
    role: 'student',
    active: true,
    studentNo: '401234890',
    majorId: 'm-cs',
    orientation: 'علم داده',
    entryYear: 1402,
    createdAt: daysAgo(390),
  },
  {
    id: 'u-student-3',
    name: 'مریم شریفی',
    email: 'maryam@hamdars.ir',
    password: '12345678',
    role: 'student',
    active: true,
    studentNo: '401237012',
    majorId: 'm-elec',
    orientation: 'الکترونیک',
    entryYear: 1403,
    createdAt: daysAgo(210),
  },
  {
    id: 'u-student-4',
    name: 'سینا مرادی',
    email: 'sina@hamdars.ir',
    password: '12345678',
    role: 'student',
    active: false,
    studentNo: '401233455',
    majorId: 'm-ind',
    orientation: 'تولید صنعتی',
    entryYear: 1402,
    createdAt: daysAgo(180),
  },
];

// --------------------------------------------------------------------------
// چارت‌های رسمی
// --------------------------------------------------------------------------
function curriculumRows(majorId: string): { courseId: string; suggestedTerm: number }[] {
  const list = courses.filter((c) => c.majorId === majorId || c.majorId === '*');
  return list.map((course, index) => ({
    courseId: course.id,
    suggestedTerm: course.majorId === '*' ? 1 + (index % 6) : 1 + Math.floor(index / 3),
  }));
}

export const curricula: Curriculum[] = [
  {
    id: 'cur-comp-1402',
    majorId: 'm-comp',
    orientation: 'نرم‌افزار',
    entryYear: 1402,
    title: 'چارت رسمی کارشناسی مهندسی کامپیوتر — ورودی ۱۴۰۲',
    official: true,
    published: true,
    rows: curriculumRows('m-comp'),
    updatedAt: daysAgo(30),
  },
  {
    id: 'cur-comp-1401',
    majorId: 'm-comp',
    orientation: 'هوش مصنوعی',
    entryYear: 1401,
    title: 'چارت رسمی کارشناسی مهندسی کامپیوتر — ورودی ۱۴۰۱',
    official: true,
    published: true,
    rows: curriculumRows('m-comp'),
    updatedAt: daysAgo(120),
  },
  {
    id: 'cur-cs-1402',
    majorId: 'm-cs',
    orientation: 'علم داده',
    entryYear: 1402,
    title: 'چارت رسمی کارشناسی علوم کامپیوتر — ورودی ۱۴۰۲',
    official: true,
    published: true,
    rows: curriculumRows('m-cs'),
    updatedAt: daysAgo(60),
  },
];

const studentPassed = ['c2111', 'c2112', 'c2113', 'c2114', 'c2115', 'c2116', 'c1021', 'c1022', 'c1013', 'c1015', 'c1024'];
const studentCurrent = ['c1011', 'c1023', 'c1041', 'c1042', 'c1044'];

export const personalCharts: PersonalChart[] = [
  {
    id: 'pc-student',
    userId: 'u-student',
    majorId: 'm-comp',
    orientation: 'نرم‌افزار',
    entryYear: 1402,
    title: 'چارت شخصی من',
    rows: courses
      .filter((c) => c.majorId === 'm-comp')
      .map((course) => ({
        courseId: course.id,
        status: studentPassed.includes(course.id)
          ? 'passed'
          : studentCurrent.includes(course.id)
            ? 'current'
            : 'remaining',
      })),
    updatedAt: daysAgo(3),
  },
];

const planItems: Selection[] = studentCurrent.map((courseId) => {
  const offering = offerings.find((o) => o.courseId === courseId)!;
  return {
    courseId,
    offeringId: offering.id,
    backupOfferingIds: offerings
      .filter((o) => o.courseId === courseId && o.id !== offering.id)
      .slice(0, 2)
      .map((o) => o.id),
  };
});

export const plans: SavedPlan[] = [
  {
    id: 'plan-main',
    ownerId: 'u-student',
    termId: TERM,
    name: 'برنامه اصلی ترم',
    note: 'انتخاب اولیه بر اساس برنامه هفتگی فعلی',
    items: planItems,
    source: 'manual',
    createdAt: daysAgo(6),
    updatedAt: minutesAgo(90),
  },
  {
    id: 'plan-alt',
    ownerId: 'u-student',
    termId: TERM,
    name: 'برنامه جایگزین — روزهای فشرده',
    note: 'سه روز حضور در دانشگاه',
    items: planItems.slice(0, 4),
    source: 'smart',
    createdAt: daysAgo(4),
    updatedAt: daysAgo(4),
  },
];

// --------------------------------------------------------------------------
// تیکت‌ها
// --------------------------------------------------------------------------
const ticket = (
  code: string,
  userId: string,
  subject: string,
  topic: string,
  priority: Ticket['priority'],
  status: Ticket['status'],
  createdAt: string,
  messages: Ticket['messages'],
  assigneeId?: string,
): Ticket => ({
  id: `t-${code.replace('T-', '')}`,
  code,
  userId,
  subject,
  topic,
  priority,
  status,
  assigneeId,
  createdAt,
  updatedAt: messages[messages.length - 1]?.createdAt ?? createdAt,
  messages,
});

export const tickets: Ticket[] = [
  ticket(
    'T-3221',
    'u-student',
    'خطا در انتخاب واحد',
    'انتخاب واحد',
    'high',
    'new',
    minutesAgo(65),
    [
      {
        id: 'm-1',
        authorId: 'u-student',
        authorName: 'علی رضایی',
        authorRole: 'student',
        body: 'سلام. هنگام ثبت نهایی برنامه، پیام «کد ارائه نامعتبر است» نمایش داده می‌شود. کد ارائه 10411 را از فهرست دروس برداشتم. لطفاً بررسی کنید.',
        internal: false,
        createdAt: minutesAgo(65),
        attachments: [{ name: 'screenshot-error.png', size: 184_320, type: 'image/png' }],
      },
    ],
  ),
  ticket(
    'T-2289',
    'u-student-2',
    'افزودن درس به چارت',
    'چارت درسی',
    'medium',
    'in_progress',
    daysAgo(1),
    [
      {
        id: 'm-1',
        authorId: 'u-student-2',
        authorName: 'رضا کریمی',
        authorRole: 'student',
        body: 'درس «کاوش داده» در چارت رسمی رشته علوم کامپیوتر دیده نمی‌شود، در حالی که در فهرست دروس موجود است. لطفاً چارت را اصلاح کنید.',
        internal: false,
        createdAt: daysAgo(1),
        attachments: [],
      },
      {
        id: 'm-2',
        authorId: 'u-supporter',
        authorName: 'مهدی حسینی',
        authorRole: 'supporter',
        body: 'درخواست شما به مدیر آموزشی ارجاع شد و پس از بازبینی چارت رسمی، نتیجه اطلاع‌رسانی می‌شود.',
        internal: false,
        createdAt: minutesAgo(540),
        attachments: [],
      },
      {
        id: 'm-3',
        authorId: 'u-edu',
        authorName: 'سارا محمدی',
        authorRole: 'edu_manager',
        body: 'چارت در حال بازبینی است؛ تا پایان هفته اصلاح می‌شود.',
        internal: true,
        createdAt: minutesAgo(420),
        attachments: [],
      },
    ],
    'u-supporter',
  ),
  ticket(
    'T-2267',
    'u-student-3',
    'عدم نمایش برخی ارائه‌ها',
    'کدهای ارائه',
    'high',
    'awaiting_student',
    daysAgo(2),
    [
      {
        id: 'm-1',
        authorId: 'u-student-3',
        authorName: 'مریم شریفی',
        authorRole: 'student',
        body: 'برای درس کنترل خطی فقط یک گروه نمایش داده می‌شود، در حالی که سه گروه در دانشگاه داریم.',
        internal: false,
        createdAt: daysAgo(2),
        attachments: [],
      },
      {
        id: 'm-2',
        authorId: 'u-supporter',
        authorName: 'مهدی حسینی',
        authorRole: 'supporter',
        body: 'لطفاً بفرمایید کد درس و گروه‌هایی که مشاهده نمی‌کنید چیست تا بررسی کنیم؟',
        internal: false,
        createdAt: minutesAgo(300),
        attachments: [],
      },
    ],
    'u-supporter',
  ),
  ticket(
    'T-2234',
    'u-student-2',
    'بازیابی برنامه هفتگی',
    'برنامه هفتگی',
    'medium',
    'answered',
    daysAgo(4),
    [
      {
        id: 'm-1',
        authorId: 'u-student-2',
        authorName: 'رضا کریمی',
        authorRole: 'student',
        body: 'برنامه هفتگی ترم گذشته را اشتباهاً حذف کردم؛ امکان بازیابی وجود دارد؟',
        internal: false,
        createdAt: daysAgo(4),
        attachments: [],
      },
      {
        id: 'm-2',
        authorId: 'u-supporter',
        authorName: 'مهدی حسینی',
        authorRole: 'supporter',
        body: 'بله. از مسیر «تنظیمات ← مدیریت داده‌ها ← بازیابی از نسخه پشتیبان» می‌توانید اطلاعات قبلی را بازگردانید. در صورت نیاز نسخه پشتیبان ترم قبل را برای شما ارسال می‌کنیم.',
        internal: false,
        createdAt: daysAgo(3),
        attachments: [],
      },
    ],
    'u-supporter',
  ),
  ticket(
    'T-2210',
    'u-student',
    'پیشنهاد بهبود رابط کاربری',
    'پیشنهاد و انتقاد',
    'low',
    'closed',
    daysAgo(9),
    [
      {
        id: 'm-1',
        authorId: 'u-student',
        authorName: 'علی رضایی',
        authorRole: 'student',
        body: 'پیشنهاد می‌کنم در نمای موبایل برنامه هفتگی، امکان جابه‌جایی بین روزها با کشیدن انگشت هم فراهم شود.',
        internal: false,
        createdAt: daysAgo(9),
        attachments: [],
      },
      {
        id: 'm-2',
        authorId: 'u-supporter',
        authorName: 'مهدی حسینی',
        authorRole: 'supporter',
        body: 'ممنون از پیشنهاد شما. در فهرست بهبودهای نسخه بعد ثبت شد.',
        internal: false,
        createdAt: daysAgo(8),
        attachments: [],
      },
    ],
    'u-supporter',
  ),
  ticket(
    'T-2198',
    'u-student-3',
    'مشکل در ورود با حساب دانشگاهی',
    'سایر',
    'medium',
    'closed',
    daysAgo(12),
    [
      {
        id: 'm-1',
        authorId: 'u-student-3',
        authorName: 'مریم شریفی',
        authorRole: 'student',
        body: 'ورود با حساب دانشگاهی خطا می‌دهد.',
        internal: false,
        createdAt: daysAgo(12),
        attachments: [],
      },
      {
        id: 'm-2',
        authorId: 'u-supporter',
        authorName: 'مهدی حسینی',
        authorRole: 'supporter',
        body: 'ورود با حساب دانشگاهی در نسخه محلی فعال نیست؛ از ورود با نام کاربری استفاده کنید.',
        internal: false,
        createdAt: daysAgo(11),
        attachments: [],
      },
    ],
    'u-supporter',
  ),
];

export function createSeedDatabase(): Database {
  return {
    version: 1,
    users,
    majors,
    courses,
    offerings,
    terms,
    curricula,
    personalCharts,
    plans,
    tickets,
    activities: [
      {
        id: 'a-1',
        actorId: 'u-edu',
        action: 'ارائه جدید برای درس ساختمان داده‌ها ثبت شد',
        target: 'کد ارائه 10232',
        createdAt: minutesAgo(5),
        tone: 'success',
      },
      {
        id: 'a-2',
        actorId: 'u-admin',
        action: 'چارت رشته مهندسی کامپیوتر ویرایش شد',
        target: 'ورودی ۱۴۰۲',
        createdAt: minutesAgo(22),
        tone: 'info',
      },
      {
        id: 'a-3',
        actorId: 'u-edu',
        action: 'درس جدید به فهرست دروس اضافه شد',
        target: 'مهندسی وب',
        createdAt: minutesAgo(45),
        tone: 'success',
      },
      {
        id: 'a-4',
        actorId: 'u-supporter',
        action: 'تیکت پاسخ داده شد',
        target: 'T-2234',
        createdAt: minutesAgo(60),
        tone: 'warning',
      },
    ],
  };
}
