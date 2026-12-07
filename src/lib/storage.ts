/* ==========================================================================
   سرویس ذخیره‌سازی محلی (LocalStorage)
   تنها نقطه دسترسی مستقیم به LocalStorage در کل پروژه.
   نکته: این نسخه چندکاربره واقعی نیست و داده‌ها بین دستگاه‌ها همگام نمی‌شوند.
   ========================================================================== */

import { z } from 'zod';
import { createSeedDatabase } from './seed';
import type { AppSettings, Database, Selection } from './types';

export const DB_KEY = 'hamdars.db.v1';
export const SETTINGS_KEY = 'hamdars.settings.v1';
export const SESSION_KEY = 'hamdars.session.v1';

export const defaultSettings: AppSettings = {
  theme: 'light',
  fontSize: 'md',
  reduceMotion: false,
  planner: {
    maxDaysOnCampus: 4,
    earliestStart: 8 * 60,
    latestEnd: 18 * 60,
    maxGapMinutes: 120,
    preferredParity: 'all',
    favoriteDays: [0, 2, 4],
    morningPreference: 'morning',
    preferredProfessors: [],
    minUnits: 12,
    maxUnits: 20,
  },
  search: {
    showInactiveCourses: false,
    preferredMajorOnly: true,
    hideFullOfferings: false,
  },
  notifications: {
    selectionReminders: true,
    smartSuggestions: true,
    ticketUpdates: true,
    emailDigest: false,
  },
};

const entitySchema = z.array(z.object({ id: z.string() }).passthrough());

const databaseSchema = z
  .object({
    version: z.number(),
    users: entitySchema,
    majors: entitySchema,
    courses: entitySchema,
    offerings: entitySchema,
    terms: entitySchema,
    curricula: entitySchema,
    personalCharts: entitySchema,
    plans: entitySchema,
    tickets: entitySchema,
    activities: entitySchema,
  })
  .passthrough();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/** مهاجرت‌های سبک برای داده‌های ذخیره‌شده پیش از این نسخه */
function migrateDatabase(db: Database): Database {
  let changed = false;
  const users = db.users.map((item) => {
    if (item.id === 'u-admin' && item.username === undefined) {
      changed = true;
      return {
        ...item,
        username: 'admin',
        password: item.password === '12345678' ? 'qwerty' : item.password,
      };
    }
    return item;
  });
  return changed ? { ...db, users } : db;
}

export function loadDatabase(): Database {
  if (!isBrowser()) return createSeedDatabase();
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) {
      const seeded = createSeedDatabase();
      persistDatabase(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    const result = databaseSchema.safeParse(parsed);
    if (!result.success) {
      const seeded = createSeedDatabase();
      persistDatabase(seeded);
      return seeded;
    }
    const migrated = migrateDatabase(parsed as Database);
    if (migrated !== parsed) persistDatabase(migrated);
    return migrated;
  } catch {
    return createSeedDatabase();
  }
}

export function persistDatabase(db: Database): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): AppSettings {
  if (!isBrowser()) return defaultSettings;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...defaultSettings,
      ...parsed,
      planner: { ...defaultSettings.planner, ...(parsed.planner ?? {}) },
      search: { ...defaultSettings.search, ...(parsed.search ?? {}) },
      notifications: { ...defaultSettings.notifications, ...(parsed.notifications ?? {}) },
    };
  } catch {
    return defaultSettings;
  }
}

export function persistSettings(settings: AppSettings): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* نادیده گرفتن خطای حجم */
  }
}

export function loadSession(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function persistSession(userId: string | null): void {
  if (!isBrowser()) return;
  try {
    if (userId) window.localStorage.setItem(SESSION_KEY, userId);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* نادیده گرفتن */
  }
}

/* -------------------- حالت پیش‌نمایش دانشجو توسط کارکنان -------------------- */
const PREVIEW_KEY = 'hamdars.preview-return';

export function loadPreviewReturn(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(PREVIEW_KEY);
  } catch {
    return null;
  }
}

export function persistPreviewReturn(userId: string | null): void {
  if (!isBrowser()) return;
  try {
    if (userId) window.localStorage.setItem(PREVIEW_KEY, userId);
    else window.localStorage.removeItem(PREVIEW_KEY);
  } catch {
    /* نادیده گرفتن */
  }
}

export interface BackupFile {
  app: 'hamdars';
  exportedAt: string;
  database: Database;
  settings: AppSettings;
}

export function buildBackup(db: Database, settings: AppSettings): BackupFile {
  return {
    app: 'hamdars',
    exportedAt: new Date().toISOString(),
    database: db,
    settings,
  };
}

export interface ImportResult {
  ok: boolean;
  error?: string;
  database?: Database;
  settings?: AppSettings;
}

export function parseBackup(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'فایل انتخاب‌شده JSON معتبر نیست.' };
  }
  const candidate = parsed as Partial<BackupFile> & { database?: unknown };
  if (!candidate || typeof candidate !== 'object' || !candidate.database) {
    return { ok: false, error: 'ساختار فایل پشتیبان هم‌درس نیست.' };
  }
  const result = databaseSchema.safeParse(candidate.database);
  if (!result.success) {
    return { ok: false, error: 'محتوای فایل پشتیبان معتبر نیست یا ناقص است.' };
  }
  return {
    ok: true,
    database: candidate.database as Database,
    settings: candidate.settings,
  };
}

export function clearStorage(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(DB_KEY);
    window.localStorage.removeItem(SETTINGS_KEY);
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* نادیده گرفتن */
  }
}

// --------------------------------------------------------------------------
// پیش‌نویس انتخاب واحد
// --------------------------------------------------------------------------

export function draftKey(userId: string): string {
  return `hamdars.draft.v1.${userId}`;
}

export function loadDraft(userId: string): Selection[] | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(draftKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (item): item is Selection =>
        Boolean(item) && typeof (item as Selection).offeringId === 'string',
    );
  } catch {
    return null;
  }
}

export function persistDraft(userId: string, selections: Selection[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(draftKey(userId), JSON.stringify(selections));
  } catch {
    /* نادیده گرفتن */
  }
}
