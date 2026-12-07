/* ==========================================================================
   مدل‌های مفهومی هم‌درس
   ========================================================================== */

export type Role = 'admin' | 'edu_manager' | 'operator' | 'supporter' | 'student';

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'مدیر کل',
  edu_manager: 'مدیر آموزشی',
  operator: 'اپراتور',
  supporter: 'پشتیبان',
  student: 'دانشجو',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: 'دسترسی کامل به همه بخش‌های سامانه، کاربران، داده‌ها و تنظیمات',
  edu_manager: 'مدیریت رشته‌ها، چارت‌ها، دروس، ارائه‌ها و گزارش‌های آموزشی',
  operator: 'ثبت و ویرایش دروس و ارائه‌ها و پاسخ به تیکت‌های ساده',
  supporter: 'مشاهده و پاسخ‌گویی به تیکت‌ها و پیگیری درخواست‌های دانشجویان',
  student: 'انتخاب واحد، برنامه‌ریزی دروس، مشاهده چارت و ارسال تیکت',
};

export type CourseKind = 'general' | 'basic' | 'core' | 'specialized';

export const COURSE_KIND_LABELS: Record<CourseKind, string> = {
  general: 'عمومی',
  basic: 'پایه',
  core: 'اصلی',
  specialized: 'تخصصی',
};

export const COURSE_KINDS: CourseKind[] = ['general', 'basic', 'core', 'specialized'];

/** الگوی برگزاری کلاس در هفته‌های زوج و فرد */
export type Parity = 'all' | 'odd' | 'even';

export const PARITY_LABELS: Record<Parity, string> = {
  all: 'هر هفته',
  odd: 'هفته فرد',
  even: 'هفته زوج',
};

export const DAY_NAMES = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
] as const;

export const DAY_NAMES_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

export interface Major {
  id: string;
  name: string;
  faculty: string;
  orientations: string[];
  entryYears: number[];
  description?: string;
}

export interface Course {
  id: string;
  majorId: string;
  /** کد درس — شناسه رسمی درس در دانشگاه */
  code: string;
  name: string;
  theoryUnits: number;
  practicalUnits: number;
  kind: CourseKind;
  prerequisites: string[];
  corequisites: string[];
  /** رنگ ثابت درس بین ۱ تا ۸ */
  colorIndex: number;
  active: boolean;
  description?: string;
}

/** یک جلسه کلاس؛ زمان‌ها به دقیقه از نیمه‌شب */
export interface Session {
  day: number;
  start: number;
  end: number;
  parity: Parity;
  location?: string;
}

export interface Offering {
  id: string;
  courseId: string;
  /** کد ارائه — مهم‌ترین شناسه برای انتخاب واحد در سامانه دانشگاه */
  code: string;
  group: number;
  professor: string;
  termId: string;
  capacity: number;
  enrolled: number;
  sessions: Session[];
  location: string;
  active: boolean;
  examNote?: string;
}

export interface Term {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface CurriculumRow {
  courseId: string;
  /** ترم پیشنهادی اخذ */
  suggestedTerm: number;
}

export interface Curriculum {
  id: string;
  majorId: string;
  orientation: string;
  entryYear: number;
  title: string;
  official: boolean;
  published: boolean;
  rows: CurriculumRow[];
  updatedAt: string;
}

export type CourseStatus = 'passed' | 'current' | 'remaining';

export interface PersonalChartRow {
  courseId: string;
  status: CourseStatus;
}

export interface PersonalChart {
  id: string;
  userId: string;
  majorId: string;
  orientation: string;
  entryYear: number;
  title: string;
  rows: PersonalChartRow[];
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  /** نام کاربری کوتاه برای ورود؛ ایمیل یا شماره دانشجویی هم پذیرفته می‌شود */
  username?: string;
  email: string;
  /** فقط برای نسخه محلی — احراز هویت واقعی نیست */
  password: string;
  role: Role;
  active: boolean;
  studentNo?: string;
  majorId?: string;
  orientation?: string;
  entryYear?: number;
  phone?: string;
  createdAt: string;
}

export interface Selection {
  courseId: string;
  offeringId: string;
  /** گروه‌های پشتیبان به ترتیب اولویت */
  backupOfferingIds: string[];
}

export interface PlanMetrics {
  totalUnits: number;
  courseCount: number;
  daysOnCampus: number;
  totalGapMinutes: number;
  maxGapMinutes: number;
  earliestStart: number;
  latestEnd: number;
  freeDays: number;
}

export interface SavedPlan {
  id: string;
  ownerId: string;
  termId: string;
  name: string;
  note?: string;
  items: Selection[];
  source: 'manual' | 'smart';
  score?: number;
  metrics?: PlanMetrics;
  createdAt: string;
  updatedAt: string;
}

export type TicketStatus = 'new' | 'in_progress' | 'awaiting_student' | 'answered' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high';

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  new: 'جدید',
  in_progress: 'در حال بررسی',
  awaiting_student: 'منتظر پاسخ دانشجو',
  answered: 'پاسخ داده شده',
  closed: 'بسته شده',
};

export const TICKET_STATUS_TONE: Record<TicketStatus, 'primary' | 'warning' | 'info' | 'success' | 'neutral'> = {
  new: 'primary',
  in_progress: 'warning',
  awaiting_student: 'info',
  answered: 'success',
  closed: 'neutral',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'پایین',
  medium: 'متوسط',
  high: 'بالا',
};

export const TICKET_PRIORITY_TONE: Record<TicketPriority, 'neutral' | 'warning' | 'danger'> = {
  low: 'neutral',
  medium: 'warning',
  high: 'danger',
};

export const TICKET_TOPICS = [
  'انتخاب واحد',
  'چارت درسی',
  'کدهای ارائه',
  'برنامه هفتگی',
  'پیشنهاد و انتقاد',
  'سایر',
] as const;
export type TicketTopic = (typeof TICKET_TOPICS)[number];

export interface TicketAttachment {
  name: string;
  size: number;
  type: string;
}

export interface TicketMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  body: string;
  internal: boolean;
  createdAt: string;
  attachments: TicketAttachment[];
}

export interface Ticket {
  id: string;
  code: string;
  userId: string;
  subject: string;
  topic: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigneeId?: string;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export interface Activity {
  id: string;
  actorId: string;
  action: string;
  target?: string;
  createdAt: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  fontSize: 'sm' | 'md' | 'lg';
  reduceMotion: boolean;
  planner: PlannerSettings;
  search: SearchSettings;
  notifications: NotificationSettings;
}

export interface PlannerSettings {
  maxDaysOnCampus: number;
  earliestStart: number;
  latestEnd: number;
  maxGapMinutes: number;
  preferredParity: Parity;
  favoriteDays: number[];
  morningPreference: 'morning' | 'evening' | 'any';
  preferredProfessors: string[];
  minUnits: number;
  maxUnits: number;
}

export interface SearchSettings {
  showInactiveCourses: boolean;
  preferredMajorOnly: boolean;
  hideFullOfferings: boolean;
}

export interface NotificationSettings {
  selectionReminders: boolean;
  smartSuggestions: boolean;
  ticketUpdates: boolean;
  emailDigest: boolean;
}

export interface Database {
  version: number;
  users: User[];
  majors: Major[];
  courses: Course[];
  offerings: Offering[];
  terms: Term[];
  curricula: Curriculum[];
  personalCharts: PersonalChart[];
  plans: SavedPlan[];
  tickets: Ticket[];
  activities: Activity[];
}
