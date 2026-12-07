/* ==========================================================================
   وضعیت مرکزی برنامه: داده‌ها، کاربر جاری، تنظیمات و عملیات
   ========================================================================== */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  Activity,
  AppSettings,
  Course,
  Curriculum,
  Database,
  Major,
  Offering,
  PersonalChart,
  PlanMetrics,
  Role,
  SavedPlan,
  Selection,
  Ticket,
  TicketAttachment,
  TicketMessage,
  TicketPriority,
  TicketStatus,
  User,
} from '@/lib/types';
import { nowIso, uid } from '@/lib/id';
import {
  buildBackup,
  clearStorage,
  defaultSettings,
  loadDatabase,
  loadDraft,
  loadPreviewReturn,
  loadSession,
  loadSettings,
  parseBackup,
  persistDatabase,
  persistDraft,
  persistPreviewReturn,
  persistSession,
  persistSettings,
} from '@/lib/storage';
import { buildMetrics } from '@/lib/planner';

export type ToastTone = 'success' | 'danger' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
}

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

export interface RegisterInput {
  name: string;
  /** نام کاربری کوتاه برای ورود؛ اگر خالی بماند از ایمیل ساخته می‌شود */
  username?: string;
  email?: string;
  password: string;
  majorId?: string;
  studentNo?: string;
  entryYear?: number;
}

interface AppContextValue {
  db: Database;
  user: User | null;
  settings: AppSettings;
  draft: Selection[];
  isLoading: boolean;
  toasts: ToastItem[];
  confirmState: ConfirmState | null;

  login: (identifier: string, password: string) => { ok: boolean; error?: string; user?: User };
  register: (input: RegisterInput) => { ok: boolean; error?: string; user?: User };
  logout: () => void;
  /** مشاهده سایت با حساب دانشجو توسط کارکنان */
  previewReturnId: string | null;
  startPreview: (userId: string) => void;
  stopPreview: () => void;
  updateProfile: (patch: Partial<User>) => void;
  changePassword: (current: string, next: string) => { ok: boolean; error?: string };

  updateSettings: (patch: Partial<AppSettings>) => void;
  updatePlannerSettings: (patch: Partial<AppSettings['planner']>) => void;
  updateSearchSettings: (patch: Partial<AppSettings['search']>) => void;
  updateNotificationSettings: (patch: Partial<AppSettings['notifications']>) => void;

  setDraft: (items: Selection[]) => void;
  addToDraft: (selection: Selection) => void;
  removeFromDraft: (courseId: string) => void;
  updateDraftItem: (courseId: string, patch: Partial<Selection>) => void;
  clearDraft: () => void;

  saveDraftAsPlan: (name: string, note?: string) => SavedPlan | null;
  savePlanItems: (planId: string, items: Selection[]) => void;
  updatePlan: (planId: string, patch: Partial<SavedPlan>) => void;
  duplicatePlan: (planId: string) => void;
  deletePlan: (planId: string) => void;
  createPlan: (name: string, items: Selection[], source?: SavedPlan['source'], termId?: string) => SavedPlan | null;

  ensurePersonalChart: () => PersonalChart | null;
  setChartStatus: (courseId: string, status: 'passed' | 'current' | 'remaining') => void;
  addCourseToChart: (courseId: string) => void;
  removeCourseFromChart: (courseId: string) => void;

  upsertMajor: (major: Major) => void;
  deleteMajor: (majorId: string) => void;
  upsertCourse: (course: Course) => void;
  deleteCourse: (courseId: string) => void;
  upsertOffering: (offering: Offering) => void;
  bulkUpsertOfferings: (offerings: Offering[]) => void;
  deleteOffering: (offeringId: string) => void;
  upsertCurriculum: (curriculum: Curriculum) => void;
  deleteCurriculum: (curriculumId: string) => void;
  upsertUser: (user: User) => void;
  deleteUser: (userId: string) => void;
  setUserRole: (userId: string, role: Role) => void;
  toggleUserActive: (userId: string) => void;

  createTicket: (input: {
    subject: string;
    topic: string;
    priority: TicketPriority;
    body: string;
    attachments?: TicketAttachment[];
  }) => Ticket | null;
  replyTicket: (ticketId: string, body: string, internal: boolean) => void;
  setTicketStatus: (ticketId: string, status: TicketStatus) => void;
  assignTicket: (ticketId: string, assigneeId: string | undefined) => void;

  notify: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  resolveConfirm: (value: boolean) => void;
  exportBackupData: () => unknown;
  importBackupData: (text: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
  metricsFor: (items: Selection[]) => PlanMetrics;
}

const AppContext = createContext<AppContextValue | null>(null);

function planMetrics(db: Database, items: Selection[]): PlanMetrics {
  return buildMetrics(
    items,
    new Map(db.offerings.map((o) => [o.id, o])),
    new Map(db.courses.map((c) => [c.id, c])),
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(() => loadDatabase());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [user, setUser] = useState<User | null>(() => {
    const sessionId = loadSession();
    if (!sessionId) return null;
    const database = loadDatabase();
    return database.users.find((u) => u.id === sessionId && u.active) ?? null;
  });
  const [previewReturnId, setPreviewReturnId] = useState<string | null>(() => loadPreviewReturn());
  const [draft, setDraftState] = useState<Selection[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const timers = useRef<number[]>([]);

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
    timers.current.push(timer);
  }, []);

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const resolveConfirm = useCallback(
    (value: boolean) => {
      setConfirmState((prev) => {
        prev?.resolve(value);
        return null;
      });
    },
    [],
  );

  // ذخیره‌سازی خودکار
  useEffect(() => {
    persistDatabase(db);
  }, [db]);

  useEffect(() => {
    persistSettings(settings);
    const root = document.documentElement;
    root.dataset.fontSize = settings.fontSize;
    root.style.setProperty(
      'color-scheme',
      settings.theme === 'dark' ? 'dark' : 'light',
    );
    const applyTheme = () => {
      const prefersDark =
        settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = settings.theme === 'dark' || prefersDark ? 'dark' : 'light';
    };
    applyTheme();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', applyTheme);
    root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
    return () => media.removeEventListener('change', applyTheme);
  }, [settings]);

  // بارگذاری پیش‌نویس بر اساس کاربر
  useEffect(() => {
    if (!user) {
      setDraftState([]);
      return;
    }
    const saved = loadDraft(user.id);
    if (saved) {
      setDraftState(saved);
      return;
    }
    const ownPlan = db.plans.find((p) => p.ownerId === user.id);
    setDraftState(ownPlan ? ownPlan.items : []);
    // فقط هنگام تغییر کاربر اجرا می‌شود
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (user) persistDraft(user.id, draft);
  }, [draft, user]);

  const pushActivity = useCallback(
    (action: string, target: string | undefined, tone: Activity['tone'], actorId: string | null) => {
      const activity: Activity = {
        id: uid('act'),
        actorId: actorId ?? 'system',
        action,
        target,
        createdAt: nowIso(),
        tone,
      };
      setDb((prev) => ({ ...prev, activities: [activity, ...prev.activities].slice(0, 40) }));
    },
    [],
  );

  const login = useCallback(
    (identifier: string, password: string) => {
      const normalized = identifier.trim().toLowerCase();
      const found = db.users.find(
        (u) =>
          u.email.toLowerCase() === normalized ||
          u.studentNo === identifier.trim() ||
          (u.username ? u.username.toLowerCase() === normalized : false),
      );
      if (!found) return { ok: false, error: 'کاربری با این نام کاربری یافت نشد.' };
      if (found.password !== password) return { ok: false, error: 'رمز عبور نادرست است.' };
      if (!found.active) return { ok: false, error: 'حساب کاربری شما غیرفعال شده است.' };
      setUser(found);
      persistSession(found.id);
      setPreviewReturnId(null);
      persistPreviewReturn(null);
      pushActivity(`${found.role === 'student' ? 'دانشجو' : 'کاربر'} وارد سامانه شد`, found.name, 'info', found.id);
      return { ok: true, user: found };
    },
    [db.users, pushActivity],
  );

  const register = useCallback(
    (input: RegisterInput) => {
      const email = (input.email ?? '').trim().toLowerCase();
      const username = (input.username ?? '').trim().toLowerCase();
      const studentNo = (input.studentNo ?? '').trim();
      const fallbackName = (username || `student${Date.now().toString().slice(-5)}`).replace(/[^a-z0-9._-]/gi, '');
      if (email && db.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: 'این ایمیل قبلاً ثبت شده است.' };
      }
      if (username && db.users.some((u) => (u.username ?? '').toLowerCase() === username)) {
        return { ok: false, error: 'این نام کاربری قبلاً گرفته شده است.' };
      }
      if (studentNo && db.users.some((u) => u.studentNo === studentNo)) {
        return { ok: false, error: 'این شماره دانشجویی قبلاً ثبت شده است.' };
      }
      const newUser: User = {
        id: uid('user'),
        name: input.name.trim(),
        username: username || fallbackName,
        email: email || `${fallbackName}@local.hamdars`,
        password: input.password,
        role: 'student',
        active: true,
        majorId: input.majorId,
        studentNo: studentNo || undefined,
        entryYear: input.entryYear,
        createdAt: nowIso(),
      };
      setDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
      }));
      setUser(newUser);
      persistSession(newUser.id);
      pushActivity('حساب دانشجویی جدید ثبت‌نام شد', newUser.name, 'success', newUser.id);
      return { ok: true, user: newUser };
    },
    [db.users, pushActivity],
  );

  const logout = useCallback(() => {
    setUser(null);
    persistSession(null);
    setPreviewReturnId(null);
    persistPreviewReturn(null);
    setDraftState([]);
  }, []);

  /** ورود موقت با حساب یک دانشجو برای بازبینی سایت توسط کارکنان */
  const startPreview = useCallback(
    (userId: string) => {
      const target = db.users.find((item) => item.id === userId);
      if (!target) return;
      const returnId = user && user.role !== 'student' ? user.id : previewReturnId;
      setPreviewReturnId(returnId);
      persistPreviewReturn(returnId);
      setUser(target);
      persistSession(target.id);
      setDraftState([]);
      notify(`پیش‌نمایش سایت با حساب «${target.name}» فعال شد.`, 'info');
    },
    [db.users, notify, previewReturnId, user],
  );

  const stopPreview = useCallback(() => {
    if (!previewReturnId) return;
    const admin = db.users.find((item) => item.id === previewReturnId);
    setPreviewReturnId(null);
    persistPreviewReturn(null);
    setDraftState([]);
    if (admin) {
      setUser(admin);
      persistSession(admin.id);
    } else {
      setUser(null);
      persistSession(null);
    }
    notify('به پنل مدیریت بازگشتید.', 'info');
  }, [db.users, notify, previewReturnId]);

  const updateProfile = useCallback(
    (patch: Partial<User>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch };
        setDb((database) => ({
          ...database,
          users: database.users.map((u) => (u.id === prev.id ? next : u)),
        }));
        return next;
      });
      notify('اطلاعات حساب کاربری به‌روزرسانی شد.');
    },
    [notify],
  );

  const changePassword = useCallback(
    (current: string, next: string) => {
      if (!user) return { ok: false, error: 'ابتدا وارد شوید.' };
      if (user.password !== current) return { ok: false, error: 'رمز عبور فعلی نادرست است.' };
      if (next.length < 8) return { ok: false, error: 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد.' };
      const updated = { ...user, password: next };
      setUser(updated);
      setDb((database) => ({
        ...database,
        users: database.users.map((u) => (u.id === updated.id ? updated : u)),
      }));
      return { ok: true };
    },
    [user],
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updatePlannerSettings = useCallback((patch: Partial<AppSettings['planner']>) => {
    setSettings((prev) => ({ ...prev, planner: { ...prev.planner, ...patch } }));
  }, []);

  const updateSearchSettings = useCallback((patch: Partial<AppSettings['search']>) => {
    setSettings((prev) => ({ ...prev, search: { ...prev.search, ...patch } }));
  }, []);

  const updateNotificationSettings = useCallback(
    (patch: Partial<AppSettings['notifications']>) => {
      setSettings((prev) => ({ ...prev, notifications: { ...prev.notifications, ...patch } }));
    },
    [],
  );

  const setDraft = useCallback((items: Selection[]) => setDraftState(items), []);

  const addToDraft = useCallback((selection: Selection) => {
    setDraftState((prev) => {
      const filtered = prev.filter((item) => item.courseId !== selection.courseId);
      return [...filtered, { ...selection, backupOfferingIds: selection.backupOfferingIds ?? [] }];
    });
  }, []);

  const removeFromDraft = useCallback((courseId: string) => {
    setDraftState((prev) => prev.filter((item) => item.courseId !== courseId));
  }, []);

  const updateDraftItem = useCallback((courseId: string, patch: Partial<Selection>) => {
    setDraftState((prev) =>
      prev.map((item) => (item.courseId === courseId ? { ...item, ...patch } : item)),
    );
  }, []);

  const clearDraft = useCallback(() => setDraftState([]), []);

  const createPlan = useCallback(
    (
      name: string,
      items: Selection[],
      source: SavedPlan['source'] = 'manual',
      termId?: string,
    ) => {
      if (!user) return null;
      const plan: SavedPlan = {
        id: uid('plan'),
        ownerId: user.id,
        termId: termId ?? db.terms.find((t) => t.active)?.id ?? '1403-2',
        name,
        items,
        source,
        metrics: planMetrics(db, items),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      setDb((prev) => ({ ...prev, plans: [...prev.plans, plan] }));
      return plan;
    },
    [db, user],
  );

  const saveDraftAsPlan = useCallback(
    (name: string, note?: string) => {
      if (!user) return null;
      const plan = createPlan(name, draft);
      if (plan) {
        if (note) {
          setDb((prev) => ({
            ...prev,
            plans: prev.plans.map((p) => (p.id === plan.id ? { ...p, note } : p)),
          }));
        }
        pushActivity('برنامه درسی جدید ذخیره شد', name, 'success', user.id);
      }
      return plan;
    },
    [createPlan, draft, pushActivity, user],
  );

  const savePlanItems = useCallback(
    (planId: string, items: Selection[]) => {
      setDb((prev) => ({
        ...prev,
        plans: prev.plans.map((plan) =>
          plan.id === planId
            ? { ...plan, items, metrics: planMetrics(prev, items), updatedAt: nowIso() }
            : plan,
        ),
      }));
    },
    [],
  );

  const updatePlan = useCallback((planId: string, patch: Partial<SavedPlan>) => {
    setDb((prev) => ({
      ...prev,
      plans: prev.plans.map((plan) =>
        plan.id === planId
          ? { ...plan, ...patch, updatedAt: nowIso() }
          : plan,
      ),
    }));
  }, []);

  const duplicatePlan = useCallback((planId: string) => {
    setDb((prev) => {
      const source = prev.plans.find((p) => p.id === planId);
      if (!source) return prev;
      const copy: SavedPlan = {
        ...source,
        id: uid('plan'),
        name: `${source.name} (کپی)`,
        items: source.items.map((item) => ({ ...item, backupOfferingIds: [...item.backupOfferingIds] })),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      return { ...prev, plans: [...prev.plans, copy] };
    });
    notify('برنامه کپی شد.', 'info');
  }, [notify]);

  const deletePlan = useCallback((planId: string) => {
    setDb((prev) => ({ ...prev, plans: prev.plans.filter((plan) => plan.id !== planId) }));
  }, []);

  const ensurePersonalChart = useCallback(() => {
    if (!user) return null;
    const existing = db.personalCharts.find((chart) => chart.userId === user.id);
    if (existing) return existing;
    const majorCourses = db.courses.filter(
      (course) => course.majorId === user.majorId || course.majorId === '*',
    );
    const chart: PersonalChart = {
      id: uid('chart'),
      userId: user.id,
      majorId: user.majorId ?? 'm-comp',
      orientation: user.orientation ?? 'نرم‌افزار',
      entryYear: user.entryYear ?? 1402,
      title: 'چارت شخصی من',
      rows: majorCourses.map((course) => ({ courseId: course.id, status: 'remaining' as const })),
      updatedAt: nowIso(),
    };
    setDb((prev) => ({ ...prev, personalCharts: [...prev.personalCharts, chart] }));
    return chart;
  }, [db.courses, db.personalCharts, user]);

  const setChartStatus = useCallback(
    (courseId: string, status: 'passed' | 'current' | 'remaining') => {
      if (!user) return;
      const chart = db.personalCharts.find((c) => c.userId === user.id);
      if (!chart) return;
      setDb((prev) => ({
        ...prev,
        personalCharts: prev.personalCharts.map((item) =>
          item.id === chart.id
            ? {
                ...item,
                rows: item.rows.map((row) =>
                  row.courseId === courseId ? { ...row, status } : row,
                ),
                updatedAt: nowIso(),
              }
            : item,
        ),
      }));
    },
    [db.personalCharts, user],
  );

  const addCourseToChart = useCallback(
    (courseId: string) => {
      if (!user) return;
      const chart = db.personalCharts.find((c) => c.userId === user.id);
      if (!chart) return;
      if (chart.rows.some((row) => row.courseId === courseId)) return;
      setDb((prev) => ({
        ...prev,
        personalCharts: prev.personalCharts.map((item) =>
          item.id === chart.id
            ? {
                ...item,
                rows: [...item.rows, { courseId, status: 'remaining' as const }],
                updatedAt: nowIso(),
              }
            : item,
        ),
      }));
    },
    [db.personalCharts, user],
  );

  const removeCourseFromChart = useCallback(
    (courseId: string) => {
      if (!user) return;
      const chart = db.personalCharts.find((c) => c.userId === user.id);
      if (!chart) return;
      setDb((prev) => ({
        ...prev,
        personalCharts: prev.personalCharts.map((item) =>
          item.id === chart.id
            ? { ...item, rows: item.rows.filter((row) => row.courseId !== courseId), updatedAt: nowIso() }
            : item,
        ),
      }));
    },
    [db.personalCharts, user],
  );

  // ------------------------------ مدیریت ------------------------------
  const upsertMajor = useCallback(
    (major: Major) => {
      setDb((prev) => {
        const exists = prev.majors.some((m) => m.id === major.id);
        return {
          ...prev,
          majors: exists
            ? prev.majors.map((m) => (m.id === major.id ? major : m))
            : [...prev.majors, major],
        };
      });
      pushActivity('رشته ذخیره شد', major.name, 'success', user?.id ?? null);
    },
    [pushActivity, user],
  );

  const deleteMajor = useCallback((majorId: string) => {
    setDb((prev) => {
      const courseIds = new Set(prev.courses.filter((c) => c.majorId === majorId).map((c) => c.id));
      return {
        ...prev,
        majors: prev.majors.filter((m) => m.id !== majorId),
        courses: prev.courses.filter((c) => c.majorId !== majorId),
        offerings: prev.offerings.filter((o) => !courseIds.has(o.courseId)),
        curricula: prev.curricula.filter((c) => c.majorId !== majorId),
        personalCharts: prev.personalCharts.filter((c) => c.majorId !== majorId),
        plans: prev.plans.map((plan) => ({
          ...plan,
          items: plan.items.filter((item) => !courseIds.has(item.courseId)),
        })),
      };
    });
  }, []);

  const upsertCourse = useCallback(
    (course: Course) => {
      setDb((prev) => {
        const exists = prev.courses.some((c) => c.id === course.id);
        return {
          ...prev,
          courses: exists
            ? prev.courses.map((c) => (c.id === course.id ? course : c))
            : [...prev.courses, course],
        };
      });
      pushActivity('درس ذخیره شد', `${course.name} (${course.code})`, 'success', user?.id ?? null);
    },
    [pushActivity, user],
  );

  const deleteCourse = useCallback((courseId: string) => {
    setDb((prev) => ({
      ...prev,
      offerings: prev.offerings.filter((o) => o.courseId !== courseId),
      curricula: prev.curricula.map((c) => ({
        ...c,
        rows: c.rows.filter((row) => row.courseId !== courseId),
      })),
      personalCharts: prev.personalCharts.map((c) => ({
        ...c,
        rows: c.rows.filter((row) => row.courseId !== courseId),
      })),
      plans: prev.plans.map((plan) => ({
        ...plan,
        items: plan.items.filter((item) => item.courseId !== courseId),
      })),
      courses: prev.courses
        .filter((c) => c.id !== courseId)
        .map((c) => ({
          ...c,
          prerequisites: c.prerequisites.filter((id) => id !== courseId),
          corequisites: c.corequisites.filter((id) => id !== courseId),
        })),
    }));
  }, []);

  const upsertOffering = useCallback(
    (offering: Offering) => {
      setDb((prev) => {
        const exists = prev.offerings.some((o) => o.id === offering.id);
        return {
          ...prev,
          offerings: exists
            ? prev.offerings.map((o) => (o.id === offering.id ? offering : o))
            : [...prev.offerings, offering],
        };
      });
      pushActivity('ارائه ذخیره شد', `کد ارائه ${offering.code}`, 'success', user?.id ?? null);
    },
    [pushActivity, user],
  );

  const bulkUpsertOfferings = useCallback(
    (items: Offering[]) => {
      setDb((prev) => {
        const incoming = new Map(items.map((item) => [item.id, item]));
        const merged = prev.offerings.map((o) => incoming.get(o.id) ?? o);
        const existingIds = new Set(prev.offerings.map((o) => o.id));
        const added = items.filter((item) => !existingIds.has(item.id));
        return { ...prev, offerings: [...merged, ...added] };
      });
      pushActivity('ورود گروهی ارائه‌ها', `${items.length} ارائه`, 'success', user?.id ?? null);
    },
    [pushActivity, user],
  );

  const deleteOffering = useCallback((offeringId: string) => {
    setDb((prev) => ({
      ...prev,
      offerings: prev.offerings.filter((o) => o.id !== offeringId),
      plans: prev.plans.map((plan) => ({
        ...plan,
        items: plan.items
          .filter((item) => item.offeringId !== offeringId)
          .map((item) => ({
            ...item,
            backupOfferingIds: item.backupOfferingIds.filter((id) => id !== offeringId),
          })),
      })),
    }));
  }, []);

  const upsertCurriculum = useCallback(
    (curriculum: Curriculum) => {
      setDb((prev) => {
        const exists = prev.curricula.some((c) => c.id === curriculum.id);
        return {
          ...prev,
          curricula: exists
            ? prev.curricula.map((c) => (c.id === curriculum.id ? curriculum : c))
            : [...prev.curricula, curriculum],
        };
      });
      pushActivity('چارت درسی ذخیره شد', curriculum.title, 'success', user?.id ?? null);
    },
    [pushActivity, user],
  );

  const deleteCurriculum = useCallback((curriculumId: string) => {
    setDb((prev) => ({
      ...prev,
      curricula: prev.curricula.filter((c) => c.id !== curriculumId),
    }));
  }, []);

  const upsertUser = useCallback(
    (target: User) => {
      setDb((prev) => {
        const exists = prev.users.some((u) => u.id === target.id);
        return {
          ...prev,
          users: exists ? prev.users.map((u) => (u.id === target.id ? target : u)) : [...prev.users, target],
        };
      });
      pushActivity('کاربر ذخیره شد', target.name, 'success', user?.id ?? null);
    },
    [pushActivity, user],
  );

  const deleteUser = useCallback((userId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      plans: prev.plans.filter((p) => p.ownerId !== userId),
      tickets: prev.tickets.filter((t) => t.userId !== userId),
      personalCharts: prev.personalCharts.filter((c) => c.userId !== userId),
    }));
  }, []);

  const setUserRole = useCallback((userId: string, role: Role) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
    }));
  }, []);

  const toggleUserActive = useCallback((userId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
    }));
  }, []);

  // ------------------------------ تیکت‌ها ------------------------------
  const createTicket = useCallback(
    (input: {
      subject: string;
      topic: string;
      priority: TicketPriority;
      body: string;
      attachments?: TicketAttachment[];
    }) => {
      if (!user) return null;
      const maxCode = db.tickets.reduce((max, ticket) => {
        const numeric = Number(ticket.code.replace('T-', ''));
        return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
      }, 2200);
      const code = `T-${maxCode + 1}`;
      const message: TicketMessage = {
        id: uid('msg'),
        authorId: user.id,
        authorName: user.name,
        authorRole: user.role,
        body: input.body,
        internal: false,
        createdAt: nowIso(),
        attachments: input.attachments ?? [],
      };
      const ticket: Ticket = {
        id: uid('ticket'),
        code,
        userId: user.id,
        subject: input.subject,
        topic: input.topic,
        priority: input.priority,
        status: 'new',
        createdAt: nowIso(),
        updatedAt: nowIso(),
        messages: [message],
      };
      setDb((prev) => ({ ...prev, tickets: [ticket, ...prev.tickets] }));
      return ticket;
    },
    [db.tickets, user],
  );

  const replyTicket = useCallback(
    (ticketId: string, body: string, internal: boolean) => {
      if (!user) return;
      const message: TicketMessage = {
        id: uid('msg'),
        authorId: user.id,
        authorName: user.name,
        authorRole: user.role,
        body,
        internal,
        createdAt: nowIso(),
        attachments: [],
      };
      setDb((prev) => ({
        ...prev,
        tickets: prev.tickets.map((ticket) => {
          if (ticket.id !== ticketId) return ticket;
          const nextStatus: TicketStatus = internal
            ? ticket.status
            : user.role === 'student'
              ? 'new'
              : 'answered';
          return {
            ...ticket,
            messages: [...ticket.messages, message],
            status: nextStatus,
            updatedAt: nowIso(),
          };
        }),
      }));
    },
    [user],
  );

  const setTicketStatus = useCallback((ticketId: string, status: TicketStatus) => {
    setDb((prev) => ({
      ...prev,
      tickets: prev.tickets.map((ticket) =>
        ticket.id === ticketId ? { ...ticket, status, updatedAt: nowIso() } : ticket,
      ),
    }));
  }, []);

  const assignTicket = useCallback((ticketId: string, assigneeId: string | undefined) => {
    setDb((prev) => ({
      ...prev,
      tickets: prev.tickets.map((ticket) =>
        ticket.id === ticketId ? { ...ticket, assigneeId, updatedAt: nowIso() } : ticket,
      ),
    }));
  }, []);

  // --------------------------- پشتیبان‌گیری ---------------------------
  const exportBackupData = useCallback(() => buildBackup(db, settings), [db, settings]);

  const importBackupData = useCallback(
    (text: string) => {
      const result = parseBackup(text);
      if (!result.ok || !result.database) {
        return { ok: false, error: result.error ?? 'فایل پشتیبان معتبر نیست.' };
      }
      setDb(result.database);
      if (result.settings) setSettings({ ...defaultSettings, ...result.settings });
      const sessionUser = result.database.users.find((u) => u.id === user?.id);
      setUser(sessionUser ?? null);
      persistSession(sessionUser?.id ?? null);
      return { ok: true };
    },
    [user?.id],
  );

  const resetAllData = useCallback(() => {
    clearStorage();
    const seeded = loadDatabase();
    setDb(seeded);
    setSettings(defaultSettings);
    setUser(null);
    setDraftState([]);
  }, []);

  const metricsFor = useCallback((items: Selection[]) => planMetrics(db, items), [db]);

  const value = useMemo<AppContextValue>(
    () => ({
      db,
      user,
      settings,
      draft,
      isLoading: false,
      toasts,
      confirmState,
      login,
      register,
      logout,
      previewReturnId,
      startPreview,
      stopPreview,
      updateProfile,
      changePassword,
      updateSettings,
      updatePlannerSettings,
      updateSearchSettings,
      updateNotificationSettings,
      setDraft,
      addToDraft,
      removeFromDraft,
      updateDraftItem,
      clearDraft,
      saveDraftAsPlan,
      savePlanItems,
      updatePlan,
      duplicatePlan,
      deletePlan,
      createPlan,
      ensurePersonalChart,
      setChartStatus,
      addCourseToChart,
      removeCourseFromChart,
      upsertMajor,
      deleteMajor,
      upsertCourse,
      deleteCourse,
      upsertOffering,
      bulkUpsertOfferings,
      deleteOffering,
      upsertCurriculum,
      deleteCurriculum,
      upsertUser,
      deleteUser,
      setUserRole,
      toggleUserActive,
      createTicket,
      replyTicket,
      setTicketStatus,
      assignTicket,
      notify,
      dismissToast,
      confirm,
      resolveConfirm,
      exportBackupData,
      importBackupData,
      resetAllData,
      metricsFor,
    }),
    [
      db,
      user,
      settings,
      draft,
      toasts,
      confirmState,
      login,
      register,
      logout,
      previewReturnId,
      startPreview,
      stopPreview,
      updateProfile,
      changePassword,
      updateSettings,
      updatePlannerSettings,
      updateSearchSettings,
      updateNotificationSettings,
      setDraft,
      addToDraft,
      removeFromDraft,
      updateDraftItem,
      clearDraft,
      saveDraftAsPlan,
      savePlanItems,
      updatePlan,
      duplicatePlan,
      deletePlan,
      createPlan,
      ensurePersonalChart,
      setChartStatus,
      addCourseToChart,
      removeCourseFromChart,
      upsertMajor,
      deleteMajor,
      upsertCourse,
      deleteCourse,
      upsertOffering,
      bulkUpsertOfferings,
      deleteOffering,
      upsertCurriculum,
      deleteCurriculum,
      upsertUser,
      deleteUser,
      setUserRole,
      toggleUserActive,
      createTicket,
      replyTicket,
      setTicketStatus,
      assignTicket,
      notify,
      dismissToast,
      confirm,
      resolveConfirm,
      exportBackupData,
      importBackupData,
      resetAllData,
      metricsFor,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp باید داخل AppProvider استفاده شود');
  return context;
}
