import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  BookOpen,
  CalendarDays,
  GraduationCap,
  Layers,
  Layers3,
  ShieldCheck,
  TrendingUp,
  TriangleAlert,
  UserCog,
  Users,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { Badge, Button, Card, PageHeader, SectionCard, StatCard } from '@/components/ui';
import { formatJalaliLong, timeAgo } from '@/lib/jalali';
import { ROLE_LABELS, ROLE_DESCRIPTIONS, type Role } from '@/lib/types';
import { toFa } from '@/lib/toFa';
import { courseUnits } from '@/lib/courses';

const ROLE_COLORS: Record<Role, string> = {
  admin: 'var(--course-3-bar)',
  edu_manager: 'var(--course-6-bar)',
  operator: 'var(--course-4-bar)',
  supporter: 'var(--course-2-bar)',
  student: 'var(--course-1-bar)',
};

export function AdminHome() {
  const { db, user } = useApp();

  const students = db.users.filter((item) => item.role === 'student');
  const staff = db.users.filter((item) => item.role !== 'student');

  const roleCounts = (['admin', 'edu_manager', 'operator', 'supporter', 'student'] as Role[]).map((role) => ({
    role,
    count: db.users.filter((item) => item.role === role).length,
  }));

  const donutGradient = useMemo(() => {
    const total = db.users.length || 1;
    let cursor = 0;
    const stops = roleCounts.map((entry) => {
      const start = (cursor / total) * 100;
      cursor += entry.count;
      const end = (cursor / total) * 100;
      return `${ROLE_COLORS[entry.role]} ${start}% ${end}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [db.users.length, roleCounts]);

  const trend = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (13 - index));
      return date;
    });
    return days.map((date) => {
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      const count = db.activities.filter((activity) => {
        const created = new Date(activity.createdAt);
        return created >= date && created < next;
      }).length;
      return { date, count };
    });
  }, [db.activities]);

  const maxTrend = Math.max(1, ...trend.map((point) => point.count));

  const alerts = useMemo(() => {
    const items: { text: string; tone: 'danger' | 'warning' | 'info'; to: string }[] = [];
    const coursesWithoutOfferings = db.courses.filter(
      (course) => !db.offerings.some((offering) => offering.courseId === course.id && offering.active),
    );
    if (coursesWithoutOfferings.length) {
      items.push({
        text: `${toFa(coursesWithoutOfferings.length)} درس بدون کد ارائه فعال است`,
        tone: 'warning',
        to: '/admin/offerings',
      });
    }
    const unpublished = db.curricula.filter((curriculum) => !curriculum.published);
    if (unpublished.length) {
      items.push({
        text: `${toFa(unpublished.length)} چارت درسی منتشر نشده است`,
        tone: 'info',
        to: '/admin/curricula',
      });
    }
    const fullOfferings = db.offerings.filter(
      (offering) => offering.capacity > 0 && offering.enrolled >= offering.capacity,
    );
    if (fullOfferings.length) {
      items.push({
        text: `${toFa(fullOfferings.length)} کد ارائه با ظرفیت تکمیل`,
        tone: 'danger',
        to: '/admin/offerings',
      });
    }
    const majorsWithoutCourses = db.majors.filter(
      (major) => !db.courses.some((course) => course.majorId === major.id),
    );
    if (majorsWithoutCourses.length) {
      items.push({
        text: `${toFa(majorsWithoutCourses.length)} رشته بدون درس تعریف‌شده`,
        tone: 'danger',
        to: '/admin/majors',
      });
    }
    return items;
  }, [db]);

  const chartTotalUnits = db.curricula.reduce(
    (sum, curriculum) =>
      sum +
      curriculum.rows.reduce((inner, row) => {
        const course = db.courses.find((item) => item.id === row.courseId);
        return inner + (course ? courseUnits(course) : 0);
      }, 0),
    0,
  );

  const maxCount = Math.max(1, ...trend.map((point) => point.count));
  const points = trend
    .map((point, index) => {
      const x = (index / (trend.length - 1)) * 100;
      const y = 100 - (point.count / maxCount) * 100;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="stack-lg">
      <PageHeader
        title="پنل مدیریت"
        icon={<ShieldCheck size={26} />}
        subtitle="مدیریت و کنترل اطلاعات دانشگاه و سامانه هم‌درس"
        actions={
          <>
            <Badge tone="primary" size="lg">
              {ROLE_LABELS[user?.role ?? 'admin']}
            </Badge>
            <Badge tone="neutral" size="lg">
              {formatJalaliLong(new Date().toISOString())}
            </Badge>
          </>
        }
      />

      <div className="stat-grid stat-grid--5">
        <StatCard
          label="کاربران"
          value={toFa(db.users.length)}
          hint={`${toFa(students.length)} دانشجو • ${toFa(staff.length)} کارمند`}
          icon={<Users size={20} />}
          tone="primary"
        />
        <StatCard
          label="رشته‌ها"
          value={toFa(db.majors.length)}
          hint={`${toFa(db.majors.reduce((sum, major) => sum + major.orientations.length, 0))} گرایش`}
          icon={<GraduationCap size={20} />}
          tone="purple"
        />
        <StatCard
          label="دروس"
          value={toFa(db.courses.length)}
          hint={`${toFa(db.courses.filter((course) => !course.active).length)} غیرفعال`}
          icon={<BookOpen size={20} />}
          tone="teal"
        />
        <StatCard
          label="کدهای ارائه"
          value={toFa(db.offerings.length)}
          hint={`در ${toFa(db.terms.filter((term) => term.active).length)} ترم فعال`}
          icon={<Layers3 size={20} />}
          tone="warning"
        />
        <StatCard
          label="چارت‌ها"
          value={toFa(db.curricula.length)}
          hint={`${toFa(chartTotalUnits)} واحد در چارت‌ها`}
          icon={<Layers size={20} />}
          tone="success"
        />
      </div>

      <div className="dash-grid">
        <SectionCard
          title="روند فعالیت کاربران"
          icon={<TrendingUp size={18} />}
          subtitle="۱۴ روز اخیر — بر اساس فعالیت‌های ثبت‌شده"
        >
          <div className="chart-box">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="line-chart" aria-label="نمودار فعالیت">
              <defs>
                <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 25, 50, 75, 100].map((line) => (
                <line key={line} x1="0" y1={line} x2="100" y2={line} stroke="var(--color-border)" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
              ))}
              <polygon points={`0,100 ${points} 100,100`} fill="url(#areaFill)" />
              <polyline points={points} fill="none" stroke="var(--color-primary)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="chart-labels">
              {trend.filter((_, index) => index % 3 === 0).map((point) => (
                <span key={point.date.toISOString()}>
                  {formatJalaliLong(point.date.toISOString()).split(' ').slice(0, 2).join(' ')}
                </span>
              ))}
            </div>
            <div className="row-between t-xs muted">
              <span>بیشترین فعالیت روزانه: {toFa(maxTrend)}</span>
              <span>مجموع رویدادها: {toFa(db.activities.length)}</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="آمار کلی کاربران" icon={<Users size={18} />} subtitle="توزیع نقش‌ها">
          <div className="ring-card">
            <div className="ring" style={{ ['--ring-value' as string]: 100, ['--ring-color' as string]: 'transparent', background: donutGradient } as React.CSSProperties}>
              <div className="ring__inner">
                <span className="ring__value num">{toFa(db.users.length)}</span>
                <span className="ring__label">کاربر</span>
              </div>
            </div>
            <div className="legend">
              {roleCounts.map((entry) => (
                <div key={entry.role} className="legend__item">
                  <span className="legend__dot" style={{ background: ROLE_COLORS[entry.role] }} />
                  <span>{ROLE_LABELS[entry.role]}</span>
                  <span className="legend__value">{toFa(entry.count)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="stack-sm mt-4">
            {(['admin', 'supporter'] as Role[]).map((role) => (
              <p key={role} className="t-xs faint" style={{ lineHeight: 1.8 }}>
                <strong>{ROLE_LABELS[role]}:</strong> {ROLE_DESCRIPTIONS[role]}
              </p>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="dash-grid--even dash-grid">
        <SectionCard
          title="فعالیت‌های اخیر"
          icon={<ActivityIcon size={18} />}
          action={
            <Link to="/admin/users" className="card__link">
              کاربران
            </Link>
          }
        >
          <div className="stack-sm">
            {db.activities.slice(0, 6).map((activity) => {
              const actor = db.users.find((item) => item.id === activity.actorId);
              return (
                <div key={activity.id} className="list-tile">
                  <span className="icon-tile icon-tile--sm">
                    <ActivityIcon size={15} />
                  </span>
                  <span className="list-tile__text">
                    <span className="list-tile__title">{activity.action}</span>
                    <span className="list-tile__desc">
                      {activity.target ? `${activity.target} • ` : ''}
                      {actor?.name ?? 'سامانه'} • {timeAgo(activity.createdAt)}
                    </span>
                  </span>
                </div>
              );
            })}
            {!db.activities.length && <p className="t-xs muted">فعالیتی ثبت نشده است.</p>}
          </div>
        </SectionCard>

        <SectionCard title="موارد مهم و هشدارها" icon={<TriangleAlert size={18} />} subtitle="اطلاعات ناقص یا نیازمند بررسی">
          <div className="stack-sm">
            {alerts.length ? (
              alerts.map((alert) => (
                <Link key={alert.text} to={alert.to} className={`checklist__item is-${alert.tone === 'danger' ? 'bad' : alert.tone === 'warning' ? 'warn' : 'ok'}`}>
                  <TriangleAlert size={14} /> {alert.text}
                </Link>
              ))
            ) : (
              <p className="t-xs muted">همه اطلاعات کامل است.</p>
            )}
          </div>
          <Button variant="soft" block className="mt-4" leadingIcon={<CalendarDays size={15} />}>
            <Link to="/admin/offerings">مدیریت کدهای ارائه</Link>
          </Button>
        </SectionCard>
      </div>

      <SectionCard title="دسترسی سریع" icon={<UserCog size={18} />}>
        <div className="quick-grid">
          {[
            { label: 'مدیریت رشته‌ها', to: '/admin/majors', icon: GraduationCap },
            { label: 'مدیریت چارت‌ها', to: '/admin/curricula', icon: Layers },
            { label: 'مدیریت دروس', to: '/admin/courses', icon: BookOpen },
            { label: 'مدیریت کدهای ارائه', to: '/admin/offerings', icon: Layers3 },
            { label: 'کاربران و نقش‌ها', to: '/admin/users', icon: Users },
            { label: 'پشتیبانی', to: '/support', icon: ShieldCheck },
          ].map((item) => (
            <Link key={item.label} to={item.to} className="quick-btn">
              <item.icon size={22} />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </SectionCard>

      <Card>
        <p className="t-xs muted" style={{ lineHeight: 2 }}>
          <strong>توجه:</strong> این پنل در نسخه محلی اجرا می‌شود و داده‌ها در همین مرورگر ذخیره
          می‌شوند. تمام اطلاعات (رشته‌ها، دروس، ارائه‌ها، کاربران) قابل ویرایش و جایگزینی با داده
          واقعی دانشگاه هستند. صفحه مستقل مدیریت استادها و امتحانات در این نسخه وجود ندارد؛ نام
          استاد به‌عنوان اطلاعات هر ارائه ذخیره می‌شود.
        </p>
      </Card>
    </div>
  );
}
