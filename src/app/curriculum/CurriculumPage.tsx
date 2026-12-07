import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  GraduationCap,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import type { Column } from '@/components/ui';
import {
  Badge,
  Button,
  Card,
  Chip,
  DataTable,
  EmptyState,
  IconButton,
  Modal,
  PageHeader,
  SearchField,
  SectionCard,
  SegmentedControl,
  SelectField,
  StatusBadge,
} from '@/components/ui';
import {
  COURSE_KINDS,
  COURSE_KIND_LABELS,
  type Course,
  type CourseKind,
  type CourseStatus,
} from '@/lib/types';
import { courseUnits } from '@/lib/courses';
import { checkCourseRequirements, suggestNextTerm } from '@/lib/prerequisites';
import { faPercent, toFa } from '@/lib/toFa';

const STATUS_LABELS: Record<CourseStatus, string> = {
  passed: 'گذرانده',
  current: 'در حال اخذ',
  remaining: 'باقی‌مانده',
};

const REQUIREMENT_STATUS_LABELS: Record<string, string> = {
  passed: 'گذرانده',
  'in-progress': 'در حال اخذ',
  missing: 'گذرانده نشده',
};

interface Row {
  course: Course;
  status: CourseStatus | 'none';
  suggestedTerm?: number;
}

export function CurriculumPage() {
  const {
    user,
    db,
    setChartStatus,
    addCourseToChart,
    removeCourseFromChart,
    ensurePersonalChart,
    notify,
    confirm,
  } = useApp();

  const [mode, setMode] = useState<'official' | 'personal'>('official');
  const [kindFilter, setKindFilter] = useState<CourseKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<CourseStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [addQuery, setAddQuery] = useState('');

  const chart = db.personalCharts.find((item) => item.userId === user?.id);
  const [majorId, setMajorId] = useState(user?.majorId ?? db.majors[0]?.id ?? '');
  const [orientation, setOrientation] = useState(user?.orientation ?? '');
  const [entryYear, setEntryYear] = useState(user?.entryYear ?? 1402);

  const major = db.majors.find((item) => item.id === majorId);
  const courseById = useMemo(() => new Map(db.courses.map((c) => [c.id, c])), [db.courses]);

  const officialChart = useMemo(() => {
    const candidates = db.curricula.filter((c) => c.majorId === majorId && c.official && c.published);
    return (
      candidates.find((c) => c.orientation === orientation && c.entryYear === entryYear) ??
      candidates.find((c) => c.orientation === orientation) ??
      candidates[0]
    );
  }, [db.curricula, majorId, orientation, entryYear]);

  const chartRows = chart?.rows ?? [];
  const passedIds = chartRows.filter((row) => row.status === 'passed').map((row) => row.courseId);
  const currentIds = chartRows.filter((row) => row.status === 'current').map((row) => row.courseId);

  const rows: Row[] = useMemo(() => {
    const result: Row[] = [];
    if (mode === 'official') {
      if (!officialChart) return result;
      for (const row of officialChart.rows) {
        const course = courseById.get(row.courseId);
        if (!course) continue;
        const personalRow = chartRows.find((item) => item.courseId === row.courseId);
        result.push({
          course,
          status: personalRow?.status ?? 'none',
          suggestedTerm: row.suggestedTerm,
        });
      }
      return result;
    }
    for (const row of chartRows) {
      const course = courseById.get(row.courseId);
      if (course) result.push({ course, status: row.status });
    }
    return result;
  }, [mode, officialChart, chartRows, courseById]);

  const stats = useMemo(() => {
    let passed = 0;
    let current = 0;
    let remaining = 0;
    for (const row of chartRows) {
      const course = courseById.get(row.courseId);
      if (!course) continue;
      const units = courseUnits(course);
      if (row.status === 'passed') passed += units;
      else if (row.status === 'current') current += units;
      else remaining += units;
    }
    return { passed, current, remaining, total: passed + current + remaining };
  }, [chartRows, courseById]);

  const progress = stats.total ? Math.round(((stats.passed + stats.current) / stats.total) * 100) : 0;

  const suggestions = useMemo(() => {
    if (!chart) return [];
    const scope = db.courses.filter(
      (course) => course.majorId === (chart.majorId ?? majorId) || course.majorId === '*',
    );
    return suggestNextTerm(scope, passedIds, currentIds, 6);
  }, [chart, db.courses, majorId, passedIds, currentIds]);

  const filtered = rows.filter((row) => {
    if (kindFilter !== 'all' && row.course.kind !== kindFilter) return false;
    if (statusFilter !== 'all' && row.status !== statusFilter) return false;
    if (query.trim()) {
      const term = query.trim();
      return row.course.name.includes(term) || row.course.code.includes(term);
    }
    return true;
  });

  const kindDistribution = COURSE_KINDS.map((kind) => {
    const units = chartRows.reduce((sum, row) => {
      const course = courseById.get(row.courseId);
      if (!course || course.kind !== kind) return sum;
      return sum + courseUnits(course);
    }, 0);
    return { kind, units };
  });

  const addableCourses = db.courses.filter(
    (course) =>
      (course.majorId === majorId || course.majorId === '*') &&
      !chartRows.some((row) => row.courseId === course.id) &&
      (addQuery.trim() === '' ||
        course.name.includes(addQuery.trim()) ||
        course.code.includes(addQuery.trim())),
  );

  const handleCreateChart = () => {
    const created = ensurePersonalChart();
    if (created) notify('چارت شخصی شما ساخته شد و قابل ویرایش است.', 'success');
  };

  const handleRemove = async (course: Course) => {
    const ok = await confirm({
      title: 'حذف درس از چارت شخصی',
      message: `درس «${course.name}» از چارت شخصی شما حذف می‌شود. چارت رسمی تغییری نمی‌کند.`,
      confirmLabel: 'حذف درس',
    });
    if (ok) {
      removeCourseFromChart(course.id);
      notify('درس از چارت شخصی حذف شد.', 'info');
    }
  };

  const columns: Column<Row>[] = [
    {
      key: 'code',
      header: 'کد درس',
      width: '84px',
      render: (row) => <span className="num fw-bold">{toFa(row.course.code)}</span>,
    },
    {
      key: 'name',
      header: 'نام درس',
      render: (row) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{row.course.name}</span>
          <span className="course-name-cell__meta">
            {row.course.theoryUnits ? `${toFa(row.course.theoryUnits)} واحد نظری` : ''}
            {row.course.practicalUnits ? ` • ${toFa(row.course.practicalUnits)} واحد عملی` : ''}
            {row.suggestedTerm ? ` • ترم پیشنهادی ${toFa(row.suggestedTerm)}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'نوع',
      width: '86px',
      render: (row) => <Badge tone="neutral">{COURSE_KIND_LABELS[row.course.kind]}</Badge>,
    },
    {
      key: 'units',
      header: 'واحد',
      width: '64px',
      render: (row) => <span className="num">{toFa(courseUnits(row.course))}</span>,
    },
    {
      key: 'requirements',
      header: 'پیش‌نیاز / هم‌نیاز',
      render: (row) => {
        const checks = checkCourseRequirements(row.course, db.courses, passedIds, currentIds);
        if (!checks.length) return <span className="t-xs faint">—</span>;
        return (
          <div className="prereq-links">
            {checks.map((check) => (
              <span
                key={`${check.courseId}-${check.kind}`}
                className={`prereq-link ${
                  check.status === 'missing' ? 'prereq-link--missing' : check.status === 'passed' ? 'prereq-link--ok' : ''
                }`}
                title={`${check.kind === 'prerequisite' ? 'پیش‌نیاز' : 'هم‌نیاز'} — ${REQUIREMENT_STATUS_LABELS[check.status] ?? ''}`}
              >
                {check.courseName}
                {check.status === 'in-progress' && ' (در حال اخذ)'}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: '150px',
      render: (row) => {
        if (mode === 'personal') {
          return (
            <select
              className="select select--plain"
              value={row.status === 'none' ? 'remaining' : row.status}
              onChange={(event) => setChartStatus(row.course.id, event.target.value as CourseStatus)}
              aria-label={`وضعیت ${row.course.name}`}
              style={{ minHeight: 36, padding: '4px 10px', fontSize: 'var(--text-xs)' }}
            >
              <option value="passed">گذرانده</option>
              <option value="current">در حال اخذ</option>
              <option value="remaining">باقی‌مانده</option>
            </select>
          );
        }
        return row.status === 'none' ? (
          <Badge tone="neutral">ثبت نشده</Badge>
        ) : (
          <StatusBadge status={row.status} label={STATUS_LABELS[row.status]} />
        );
      },
    },
    {
      key: 'actions',
      header: 'عملیات',
      width: '90px',
      align: 'end',
      render: (row) => (
        <div className="cell-actions">
          {mode === 'personal' ? (
            <IconButton
              label="حذف از چارت"
              size="sm"
              variant="ghost"
              icon={<Trash2 size={15} />}
              onClick={() => void handleRemove(row.course)}
            />
          ) : (
            <IconButton
              label="ثبت وضعیت در چارت شخصی"
              size="sm"
              variant="ghost"
              icon={<CheckCircle2 size={15} />}
              onClick={() => {
                if (!chart) {
                  handleCreateChart();
                  notify('ابتدا چارت شخصی ساخته شد؛ دوباره تلاش کنید.', 'info');
                  return;
                }
                setChartStatus(row.course.id, row.status === 'passed' ? 'remaining' : 'passed');
              }}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="چارت درسی رشته"
        icon={<Layers size={26} />}
        subtitle="مدیریت و پیگیری دروس رشته تحصیلی شما"
        actions={
          <>
            {!chart && (
              <Button variant="primary" onClick={handleCreateChart} leadingIcon={<Plus size={16} />}>
                ساخت چارت شخصی
              </Button>
            )}
            {chart && mode === 'personal' && (
              <Button variant="primary" onClick={() => setAddOpen(true)} leadingIcon={<Plus size={16} />}>
                افزودن درس
              </Button>
            )}
            <Link to="/courses/select">
              <Button variant="secondary" leadingIcon={<BookOpen size={16} />}>
                انتخاب واحد
              </Button>
            </Link>
          </>
        }
      />

      <Card>
        <div className="curriculum-toolbar">
          <SelectField
            label="رشته"
            value={majorId}
            onChange={(event) => {
              setMajorId(event.target.value);
              const next = db.majors.find((m) => m.id === event.target.value);
              setOrientation(next?.orientations[0] ?? '');
            }}
            wrapClassName="grow"
          >
            {db.majors.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="گرایش"
            value={orientation}
            onChange={(event) => setOrientation(event.target.value)}
            wrapClassName="grow"
          >
            {(major?.orientations ?? []).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="سال ورود"
            value={String(entryYear)}
            onChange={(event) => setEntryYear(Number(event.target.value))}
            wrapClassName="grow"
          >
            {(major?.entryYears ?? [1402]).map((year) => (
              <option key={year} value={year}>
                {toFa(year)}
              </option>
            ))}
          </SelectField>
          <div className="row gap-2" style={{ alignSelf: 'flex-end' }}>
            <SegmentedControl
              items={[
                { id: 'official', label: 'چارت رسمی', icon: <GraduationCap size={15} /> },
                { id: 'personal', label: 'چارت شخصی', icon: <Layers size={15} /> },
              ]}
              value={mode}
              onChange={(value) => setMode(value as 'official' | 'personal')}
              ariaLabel="نوع چارت"
            />
          </div>
        </div>
      </Card>

      <div className="curriculum-grid">
        <Card>
          <div className="progress-card">
            <div
              className="ring"
              style={{
                ['--ring-value' as string]: progress,
                ['--ring-color' as string]: 'var(--color-success)',
              }}
            >
              <div className="ring__inner">
                <span className="ring__value">{faPercent(progress)}</span>
                <span className="ring__label">تکمیل</span>
              </div>
            </div>
            <div className="status-table grow">
              <div className="status-row">
                <span className="status-row__dot" style={{ background: 'var(--color-success)' }} />
                <span>گذرانده</span>
                <span className="status-row__value">{toFa(stats.passed)} واحد</span>
              </div>
              <div className="status-row">
                <span className="status-row__dot" style={{ background: 'var(--color-primary)' }} />
                <span>در حال اخذ</span>
                <span className="status-row__value">{toFa(stats.current)} واحد</span>
              </div>
              <div className="status-row">
                <span className="status-row__dot" style={{ background: 'var(--color-border-strong)' }} />
                <span>باقی‌مانده</span>
                <span className="status-row__value">{toFa(stats.remaining)} واحد</span>
              </div>
              <div className="status-row" style={{ paddingTop: 6, borderTop: '1px solid var(--color-border)' }}>
                <span className="fw-bold">مجموع</span>
                <span className="status-row__value">{toFa(stats.total)} واحد</span>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <div className="row-between mb-4">
            <h2 className="card__title">
              <GraduationCap size={18} /> وضعیت فارغ‌التحصیلی
            </h2>
            <Badge tone={stats.remaining === 0 ? 'success' : 'warning'}>
              {stats.remaining === 0 ? 'آماده فارغ‌التحصیلی' : `حدود ${toFa(Math.ceil(stats.remaining / 12))} ترم باقی‌مانده`}
            </Badge>
          </div>
          <p className="t-xs muted" style={{ lineHeight: 1.9 }}>
            برای فارغ‌التحصیلی باید تمام دروس چارت با وضعیت «گذرانده» ثبت شود. وضعیت دروس را در
            چارت شخصی به‌روز کنید تا پیشنهاد ترم بعد دقیق‌تر شود.
          </p>
          <div className="mini-stats mt-4">
            <div className="mini-stat">
              <span className="mini-stat__label">دروس باقی‌مانده</span>
              <span className="mini-stat__value num">
                {toFa(chartRows.filter((row) => row.status === 'remaining').length)}
              </span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat__label">دروس گذرانده</span>
              <span className="mini-stat__value num">
                {toFa(chartRows.filter((row) => row.status === 'passed').length)}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="card__title mb-4">
            <Sparkles size={18} /> پیشنهاد ترم بعد
          </h2>
          {suggestions.length ? (
            <div className="stack-sm">
              {suggestions.slice(0, 4).map((course) => (
                <div key={course.id} className="list-tile">
                  <span className="icon-tile icon-tile--sm">{toFa(courseUnits(course))}</span>
                  <span className="list-tile__text">
                    <span className="list-tile__title">{course.name}</span>
                    <span className="list-tile__desc">
                      کد {toFa(course.code)} • {COURSE_KIND_LABELS[course.kind]}
                    </span>
                  </span>
                  <Link
                    to={`/courses/select?q=${course.code}`}
                    className="icon-mini"
                    aria-label={`انتخاب درس ${course.name}`}
                  >
                    <Plus size={14} />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="t-xs muted">پس از ثبت وضعیت دروس، پیشنهاد نمایش داده می‌شود.</p>
          )}
        </Card>
      </div>

      <SectionCard
        title={mode === 'official' ? 'دروس چارت رسمی' : 'دروس چارت شخصی من'}
        icon={<Layers size={18} />}
        subtitle={
          mode === 'official'
            ? officialChart?.title ?? 'چارت رسمی برای این رشته و ورودی تعریف نشده است'
            : 'وضعیت دروس را می‌توانید تغییر دهید؛ چارت شخصی مستقل از چارت رسمی است'
        }
      >
        <div className="toolbar-row mb-4">
          <SearchField value={query} onChange={setQuery} placeholder="جستجوی درس در چارت…" />
          <div className="row-wrap gap-1">
            <Chip active={kindFilter === 'all'} onClick={() => setKindFilter('all')}>
              همه دروس
            </Chip>
            {COURSE_KINDS.map((kind) => (
              <Chip key={kind} active={kindFilter === kind} onClick={() => setKindFilter(kind)}>
                {COURSE_KIND_LABELS[kind]}
              </Chip>
            ))}
          </div>
          <div className="row-wrap gap-1">
            <Chip active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>
              همه وضعیت‌ها
            </Chip>
            {(['passed', 'current', 'remaining'] as CourseStatus[]).map((status) => (
              <Chip key={status} active={statusFilter === status} onClick={() => setStatusFilter(status)}>
                {STATUS_LABELS[status]}
              </Chip>
            ))}
          </div>
        </div>

        {mode === 'official' && !officialChart ? (
          <EmptyState
            icon={<TriangleAlert size={26} />}
            title="چارت رسمی یافت نشد"
            description="برای این رشته، گرایش و سال ورود چارت رسمی منتشر نشده است. از چارت شخصی استفاده کنید یا با پشتیبانی تماس بگیرید."
            action={
              <Button variant="secondary" onClick={() => setMode('personal')}>
                رفتن به چارت شخصی
              </Button>
            }
          />
        ) : mode === 'personal' && !chart ? (
          <EmptyState
            icon={<Layers size={26} />}
            title="چارت شخصی ساخته نشده است"
            description="با ساخت چارت شخصی، می‌توانید وضعیت دروس خود را ثبت و ویرایش کنید."
            action={
              <Button variant="primary" onClick={handleCreateChart}>
                ساخت چارت شخصی
              </Button>
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            rowKey={(row) => row.course.id}
            emptyTitle="درسی مطابق فیلترها یافت نشد"
            emptyDescription="فیلترها یا عبارت جستجو را تغییر دهید."
            emptyAction={
              <Button
                variant="secondary"
                leadingIcon={<Search size={15} />}
                onClick={() => {
                  setQuery('');
                  setKindFilter('all');
                  setStatusFilter('all');
                }}
              >
                پاک‌سازی فیلترها
              </Button>
            }
          />
        )}

        <div className="row-between mt-4 t-xs muted">
          <span>{toFa(filtered.length)} درس نمایش داده شد</span>
          <Link to="/courses/review" className="card__link">
            مرور نهایی انتخاب واحد <ChevronLeft size={14} />
          </Link>
        </div>
      </SectionCard>

      <SectionCard title="توزیع واحدها بر اساس نوع درس" icon={<Layers size={18} />}>
        <div className="row gap-6" style={{ flexWrap: 'wrap' }}>
          <div className="ring" style={{ ['--ring-value' as string]: progress, ['--ring-color' as string]: 'var(--color-primary)' }}>
            <div className="ring__inner">
              <span className="ring__value num">{toFa(stats.total)}</span>
              <span className="ring__label">مجموع واحد</span>
            </div>
          </div>
          <div className="legend">
            {kindDistribution.map((item, index) => (
              <div key={item.kind} className="legend__item">
                <span
                  className="legend__dot"
                  style={{ background: `var(--course-${index + 1}-bar)` }}
                />
                <span>{COURSE_KIND_LABELS[item.kind]}</span>
                <span className="legend__value">{toFa(item.units)} واحد</span>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="افزودن درس به چارت شخصی"
        subtitle="دروس قابل افزودن از رشته انتخاب‌شده"
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setAddOpen(false)}>
            بستن
          </Button>
        }
      >
        <div className="stack">
          <SearchField value={addQuery} onChange={setAddQuery} placeholder="جستجوی نام یا کد درس…" />
          <div className="stack-sm" style={{ maxHeight: 360, overflowY: 'auto' }}>
            {addableCourses.length ? (
              addableCourses.map((course) => (
                <div key={course.id} className="list-tile">
                  <span className="icon-tile icon-tile--sm">{toFa(courseUnits(course))}</span>
                  <span className="list-tile__text">
                    <span className="list-tile__title">{course.name}</span>
                    <span className="list-tile__desc">
                      کد {toFa(course.code)} • {COURSE_KIND_LABELS[course.kind]}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    variant="soft"
                    leadingIcon={<Plus size={14} />}
                    onClick={() => {
                      addCourseToChart(course.id);
                      notify(`درس «${course.name}» به چارت شخصی اضافه شد.`, 'success');
                    }}
                  >
                    افزودن
                  </Button>
                </div>
              ))
            ) : (
              <p className="t-sm muted" style={{ padding: 12 }}>
                همه دروس این رشته در چارت شما ثبت شده‌اند.
              </p>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
