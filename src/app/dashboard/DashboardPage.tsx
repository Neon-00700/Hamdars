import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { asset } from '@/lib/asset';
import {
  ArrowLeft,
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronLeft,
  Download,
  GraduationCap,
  Layers,
  Layers3,
  Sparkles,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Card,
  ProgressBar,
  SectionCard,
  SegmentedControl,
  StatCard,
} from '@/components/ui';
import { WeeklyGrid, DayScheduleCards } from '@/components/domain/WeeklyGrid';
import { ConflictAlert } from '@/components/domain/ConflictAlert';
import { buildEntries, totalSelectedUnits } from '@/lib/entries';
import { courseUnits } from '@/lib/courses';
import { findConflicts } from '@/lib/conflict';
import { useMediaQuery } from '@/lib/hooks';
import { dayLabel, toFa } from '@/lib/toFa';
import { formatJalaliLong } from '@/lib/jalali';

export function DashboardPage() {
  const { user, db, draft, settings } = useApp();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [week, setWeek] = useState<'odd' | 'even'>('odd');

  const term = db.terms.find((item) => item.active) ?? db.terms[0];
  const chart = db.personalCharts.find((item) => item.userId === user?.id);
  const major = db.majors.find((item) => item.id === user?.majorId);

  const entries = useMemo(
    () => buildEntries(draft, db.courses, db.offerings),
    [draft, db.courses, db.offerings],
  );

  const conflicts = useMemo(() => {
    const sessions = entries.flatMap((entry) =>
      entry.sessions.map((session) => ({
        ...session,
        offeringId: entry.offering.id,
        courseId: entry.course.id,
        courseName: entry.course.name,
        offeringCode: entry.offering.code,
      })),
    );
    return findConflicts(sessions);
  }, [entries]);

  const units = totalSelectedUnits(draft, db.courses);
  const courseById = useMemo(() => new Map(db.courses.map((c) => [c.id, c])), [db.courses]);

  const chartStats = useMemo(() => {
    if (!chart) return { passed: 0, current: 0, remaining: 0, total: 0 };
    let passed = 0;
    let current = 0;
    let remaining = 0;
    let total = 0;
    for (const row of chart.rows) {
      const course = courseById.get(row.courseId);
      if (!course) continue;
      const value = courseUnits(course);
      total += value;
      if (row.status === 'passed') passed += value;
      else if (row.status === 'current') current += value;
      else remaining += value;
    }
    return { passed, current, remaining, total };
  }, [chart, courseById]);

  const progress = chartStats.total
    ? Math.round(((chartStats.passed + chartStats.current) / chartStats.total) * 100)
    : 0;

  const missingBackups = draft.filter((item) => item.backupOfferingIds.length === 0).length;
  const todos = [
    {
      title: 'تکمیل انتخاب واحد',
      desc: `حداقل ${toFa(settings.planner.minUnits)} واحد لازم است`,
      done: units >= settings.planner.minUnits,
      to: '/courses/select',
    },
    {
      title: 'بررسی تداخل زمانی',
      desc: conflicts.length ? `${toFa(conflicts.length)} تداخل باقی مانده` : 'بدون تداخل',
      done: conflicts.length === 0 && draft.length > 0,
      to: '/courses/review',
    },
    {
      title: 'انتخاب گروه‌های پشتیبان',
      desc: missingBackups ? `برای ${toFa(missingBackups)} درس گروه پشتیبان انتخاب نشده` : 'همه دروس گروه پشتیبان دارند',
      done: draft.length > 0 && missingBackups === 0,
      to: '/courses/select',
    },
    {
      title: 'ذخیره برنامه جایگزین',
      desc: `${toFa(db.plans.filter((plan) => plan.ownerId === user?.id).length)} برنامه ذخیره شده`,
      done: db.plans.filter((plan) => plan.ownerId === user?.id).length > 1,
      to: '/plans',
    },
  ];

  const firstBusyDay = entries
    .flatMap((entry) => entry.sessions.filter((s) => s.parity === 'all' || s.parity === week))
    .map((s) => s.day)
    .sort((a, b) => a - b)[0];
  const [mobileDay, setMobileDay] = useState(firstBusyDay ?? 0);

  const quickActions = [
    { label: 'انتخاب واحد جدید', icon: Layers3, to: '/courses/select' },
    { label: 'مشاهده چارت', icon: Layers, to: '/curriculum' },
    { label: 'پیشنهاد هوشمند', icon: Sparkles, to: '/plans' },
    { label: 'ساخت برنامه', icon: CalendarDays, to: '/schedule' },
    { label: 'خروجی برنامه', icon: Download, to: '/schedule' },
  ];

  return (
    <div className="stack-lg">
      <section className="banner">
        <span className="banner__top">
          <span className="banner__term">
            <CalendarDays size={14} />
            ترم: {term?.label ?? '—'}
          </span>
        </span>
        <img className="banner__art" src={asset('campus.jpg')} alt="" aria-hidden />
        <div className="banner__content">
          <h1 className="banner__greeting">
            سلام، {user?.name} <span aria-hidden>👋</span>
          </h1>
          <p className="banner__sub">به دستیار هوشمند انتخاب واحد خوش آمدید.</p>
          <div className="row-wrap gap-2" style={{ justifyContent: 'flex-end' }}>
            <Badge tone="primary" icon={<GraduationCap size={12} />}>
              {major?.name ?? 'بدون رشته'}
            </Badge>
            {user?.orientation && <Badge tone="neutral">{user.orientation}</Badge>}
            <Badge tone="neutral">ورودی {toFa(user?.entryYear ?? '—')}</Badge>
          </div>
          <p className="t-xs faint">
            {formatJalaliLong(new Date().toISOString())} — {term?.label}
          </p>
        </div>
      </section>

      {conflicts.length > 0 && <ConflictAlert conflicts={conflicts} />}

      <div className="stat-grid">
        <StatCard
          label="واحدهای انتخاب‌شده"
          value={`${toFa(units)} واحد`}
          hint={`از حداکثر ${toFa(settings.planner.maxUnits)} واحد`}
          icon={<Layers3 size={22} />}
          tone="primary"
          onClick={() => navigate('/courses/select')}
        />
        <StatCard
          label="دروس انتخاب‌شده"
          value={`${toFa(draft.length)} درس`}
          hint={draft.length ? 'قابل ویرایش در انتخاب واحد' : 'هنوز درسی انتخاب نشده'}
          icon={<CalendarDays size={22} />}
          tone="teal"
          onClick={() => navigate('/courses/select')}
        />
        <StatCard
          label="واحدهای گذرانده"
          value={`${toFa(chartStats.passed)} واحد`}
          hint={`در حال اخذ: ${toFa(chartStats.current)} واحد`}
          icon={<GraduationCap size={22} />}
          tone="success"
          onClick={() => navigate('/curriculum')}
        />
        <StatCard
          label="پیشرفت چارت درسی"
          value={`${toFa(progress)}٪`}
          hint={chart ? `${toFa(chartStats.remaining)} واحد باقی‌مانده` : 'چارت شخصی ساخته نشده'}
          icon={<TrendingUp size={22} />}
          tone="purple"
          onClick={() => navigate('/curriculum')}
        />
      </div>

      <div className="dash-grid">
        <SectionCard
          title="برنامه هفتگی (هفته جاری)"
          icon={<CalendarDays size={18} />}
          subtitle={`${toFa(draft.length)} درس • ${toFa(units)} واحد • ${term?.label ?? ''}`}
          action={
            <>
              <SegmentedControl
                items={[
                  { id: 'odd', label: 'هفته فرد' },
                  { id: 'even', label: 'هفته زوج' },
                ]}
                value={week}
                onChange={(value) => setWeek(value as 'odd' | 'even')}
                ariaLabel="انتخاب هفته"
              />
              <Link to="/schedule" className="card__link hide-mobile">
                مشاهده کامل <ChevronLeft size={14} />
              </Link>
            </>
          }
        >
          {draft.length === 0 ? (
            <div className="notice notice--info">
              <Sparkles size={16} className="notice__icon" />
              <span>
                هنوز درسی انتخاب نکرده‌اید. از بخش «انتخاب واحد» شروع کنید یا برنامه ترم را از
                نمونه‌ها بسازید.
              </span>
            </div>
          ) : isMobile ? (
            <div className="stack">
              <div className="day-picker">
                {[0, 1, 2, 3, 4, 5].map((day) => (
                  <button
                    key={day}
                    type="button"
                    className={`day-picker__item${mobileDay === day ? ' is-active' : ''}`}
                    onClick={() => setMobileDay(day)}
                  >
                    {dayLabel(day)}
                  </button>
                ))}
              </div>
              <DayScheduleCards
                entries={entries}
                week={week}
                day={mobileDay}
                onEntryClick={() => navigate('/schedule')}
              />
            </div>
          ) : (
            <WeeklyGrid entries={entries} week={week} compact onEntryClick={() => navigate('/schedule')} />
          )}
          <div className="row-between mt-4 t-xs muted">
            <span>
              <Check size={13} /> {conflicts.length ? 'تداخل دارد' : 'بدون تداخل'} •{' '}
              {toFa(new Set(entries.flatMap((e) => e.sessions.map((s) => s.day))).size)} روز حضور
            </span>
            <Link to="/courses/review" className="card__link">
              مرور نهایی <ChevronLeft size={14} />
            </Link>
          </div>
        </SectionCard>

        <div className="stack">
          <SectionCard
            title="کارهای پیش رو"
            icon={<Check size={18} />}
            subtitle="برای آماده‌سازی نهایی انتخاب واحد"
            action={
              <Link to="/courses/review" className="card__link hide-mobile">
                همه <ChevronLeft size={14} />
              </Link>
            }
          >
            <div className="todo-list">
              {todos.map((todo) => (
                <button
                  key={todo.title}
                  type="button"
                  className={`todo-item${todo.done ? ' is-done' : ''}`}
                  onClick={() => navigate(todo.to)}
                  style={{ textAlign: 'start', width: '100%' }}
                >
                  <span className="todo-item__check">
                    <Check size={13} strokeWidth={3} />
                  </span>
                  <span className="stack-sm grow" style={{ gap: 0 }}>
                    <span className="todo-item__title">{todo.title}</span>
                    <span className="todo-item__desc">{todo.desc}</span>
                  </span>
                  {!todo.done && <ArrowLeft size={15} className="faint" />}
                </button>
              ))}
            </div>
          </SectionCard>

          <Card>
            <div className="row-between mb-4">
              <h2 className="card__title">
                <TrendingUp size={18} /> وضعیت تحصیلی
              </h2>
              <Link to="/curriculum" className="card__link">
                چارت <ChevronLeft size={14} />
              </Link>
            </div>
            {chart ? (
              <div className="stack">
                <ProgressBar value={progress} label="پیشرفت کل چارت" tone="success" />
                <div className="mini-stats">
                  <div className="mini-stat">
                    <span className="mini-stat__label">گذرانده</span>
                    <span className="mini-stat__value num">{toFa(chartStats.passed)}</span>
                  </div>
                  <div className="mini-stat">
                    <span className="mini-stat__label">در حال اخذ</span>
                    <span className="mini-stat__value num">{toFa(chartStats.current)}</span>
                  </div>
                  <div className="mini-stat">
                    <span className="mini-stat__label">باقی‌مانده</span>
                    <span className="mini-stat__value num">{toFa(chartStats.remaining)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="notice notice--warning">
                <TriangleAlert size={16} className="notice__icon" />
                <span>
                  چارت شخصی شما ساخته نشده است.{' '}
                  <Link to="/curriculum" className="fw-bold">
                    ساخت چارت شخصی
                  </Link>
                </span>
              </div>
            )}
          </Card>
        </div>
      </div>

      <SectionCard title="دسترسی سریع" icon={<ArrowLeftRight size={18} />} subtitle="مسیرهای پرکاربرد">
        <div className="quick-grid">
          {quickActions.map((action) => (
            <Link key={action.label} to={action.to} className="quick-btn">
              <action.icon size={22} />
              <span>{action.label}</span>
            </Link>
          ))}
        </div>
      </SectionCard>

      <div className="row-between t-xs muted" style={{ paddingInline: 4 }}>
        <span>هم‌درس — نسخه محلی ۱.۰</span>
        <Link to="/support" className="row gap-1 fw-bold">
          پشتیبانی <ChevronLeft size={13} />
        </Link>
      </div>
    </div>
  );
}
