import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  CircleAlert,
  Info,
  Layers3,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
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
  Toggle,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { SelectionSteps } from '@/components/domain/SelectionSteps';
import { UnitCounter } from '@/components/domain/UnitCounter';
import { ConflictAlert } from '@/components/domain/ConflictAlert';
import { WeeklyGrid } from '@/components/domain/WeeklyGrid';
import { CodeChip } from '@/components/domain/CodeChip';
import {
  COURSE_KINDS,
  COURSE_KIND_LABELS,
  type Course,
  type CourseKind,
  type Offering,
  type Selection,
} from '@/lib/types';
import {
  capacityStatus,
  courseUnits,
  findOffering,
  groupLabel,
  remainingSeats,
  sessionsSummary,
} from '@/lib/courses';
import { checkCourseRequirements } from '@/lib/prerequisites';
import { conflictsWithSelection, findConflicts } from '@/lib/conflict';
import { buildEntries, totalSelectedUnits } from '@/lib/entries';
import { toFa } from '@/lib/toFa';

interface CourseRow {
  course: Course;
  offerings: Offering[];
  selected: Selection | undefined;
  conflict: boolean;
  blocked: boolean;
  totalCapacity: number;
  totalEnrolled: number;
}

export function SelectCoursesPage() {
  const {
    db,
    user,
    draft,
    settings,
    addToDraft,
    removeFromDraft,
    updateDraftItem,
    clearDraft,
    notify,
    confirm,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [kindFilter, setKindFilter] = useState<CourseKind | 'all'>('all');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [hideFull, setHideFull] = useState(settings.search.hideFullOfferings);
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);

  const term = db.terms.find((item) => item.active) ?? db.terms[0];
  const chart = db.personalCharts.find((item) => item.userId === user?.id);
  const passedIds = chart?.rows.filter((row) => row.status === 'passed').map((row) => row.courseId) ?? [];
  const currentIds = chart?.rows.filter((row) => row.status === 'current').map((row) => row.courseId) ?? [];

  const selectedEntries = useMemo(
    () => buildEntries(draft, db.courses, db.offerings),
    [draft, db.courses, db.offerings],
  );

  const conflicts = useMemo(() => {
    const sessions = selectedEntries.flatMap((entry) =>
      entry.sessions.map((session) => ({
        ...session,
        offeringId: entry.offering.id,
        courseId: entry.course.id,
        courseName: entry.course.name,
        offeringCode: entry.offering.code,
      })),
    );
    return findConflicts(sessions);
  }, [selectedEntries]);

  const conflictOfferingIds = useMemo(
    () => new Set(conflicts.flatMap((conflict) => [conflict.a.offeringId, conflict.b.offeringId])),
    [conflicts],
  );

  const scopedCourses = useMemo(
    () =>
      db.courses.filter(
        (course) =>
          course.active &&
          (course.majorId === user?.majorId || course.majorId === '*') &&
          (settings.search.showInactiveCourses || course.active),
      ),
    [db.courses, user?.majorId, settings.search.showInactiveCourses],
  );

  const rows: CourseRow[] = useMemo(() => {
    return scopedCourses
      .map((course) => {
        const offerings = db.offerings.filter(
          (offering) =>
            offering.courseId === course.id && offering.termId === term?.id && offering.active,
        );
        if (!offerings.length) return null;
        const selected = draft.find((item) => item.courseId === course.id);
        const checks = checkCourseRequirements(course, db.courses, passedIds, currentIds);
        return {
          course,
          offerings,
          selected,
          conflict: Boolean(selected && conflictOfferingIds.has(selected.offeringId)),
          blocked: checks.some((check) => check.kind === 'prerequisite' && check.status === 'missing'),
          totalCapacity: offerings.reduce((sum, offering) => sum + offering.capacity, 0),
          totalEnrolled: offerings.reduce((sum, offering) => sum + offering.enrolled, 0),
        };
      })
      .filter((row): row is CourseRow => Boolean(row));
  }, [scopedCourses, db.offerings, db.courses, term?.id, draft, passedIds, currentIds, conflictOfferingIds]);

  const filteredRows = useMemo(() => {
    const term2 = query.trim();
    return rows.filter((row) => {
      if (kindFilter !== 'all' && row.course.kind !== kindFilter) return false;
      if (eligibleOnly && row.blocked) return false;
      if (hideFull && row.offerings.every((offering) => offering.enrolled >= offering.capacity)) return false;
      if (!term2) return true;
      const haystack = [
        row.course.name,
        row.course.code,
        ...row.offerings.flatMap((offering) => [
          offering.code,
          offering.professor,
          String(offering.group),
          offering.location,
        ]),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term2.toLowerCase());
    });
  }, [rows, kindFilter, eligibleOnly, hideFull, query]);

  const openRow = openCourseId ? rows.find((row) => row.course.id === openCourseId) : null;
  const units = totalSelectedUnits(draft, db.courses);

  const pickOffering = (course: Course, offering: Offering) => {
    const others = draft
      .filter((item) => item.courseId !== course.id)
      .map((item) => {
        const otherOffering = findOffering(db.offerings, item.offeringId);
        const otherCourse = db.courses.find((c) => c.id === item.courseId);
        return otherOffering && otherCourse ? { offering: otherOffering, courseName: otherCourse.name } : null;
      })
      .filter((item): item is { offering: Offering; courseName: string } => Boolean(item));
    const conflictsFound = conflictsWithSelection(offering, course.name, others);
    const existing = draft.find((item) => item.courseId === course.id);

    if (existing) {
      updateDraftItem(course.id, { offeringId: offering.id });
      notify(`گروه درس «${course.name}» به ${groupLabel(offering)} تغییر کرد.`, 'info');
    } else {
      addToDraft({ courseId: course.id, offeringId: offering.id, backupOfferingIds: [] });
      notify(`درس «${course.name}» با کد ارائه ${offering.code} افزوده شد.`, 'success');
    }

    if (conflictsFound.length) {
      notify(`هشدار: این گروه با ${toFa(conflictsFound.length)} کلاس دیگر تداخل زمانی دارد.`, 'warning');
    }
    if (offering.enrolled >= offering.capacity) {
      notify('ظرفیت این گروه تکمیل است؛ برای برنامه‌ریزی ثبت شد.', 'warning');
    }
  };

  const toggleBackup = (courseId: string, offeringId: string) => {
    const item = draft.find((entry) => entry.courseId === courseId);
    if (!item) return;
    const exists = item.backupOfferingIds.includes(offeringId);
    updateDraftItem(courseId, {
      backupOfferingIds: exists
        ? item.backupOfferingIds.filter((id) => id !== offeringId)
        : [...item.backupOfferingIds, offeringId],
    });
  };

  const removeCourse = (course: Course) => {
    removeFromDraft(course.id);
    notify(`درس «${course.name}» از انتخاب‌ها حذف شد.`, 'info');
  };

  const handleClear = async () => {
    const ok = await confirm({
      title: 'پاک‌سازی انتخاب‌ها',
      message: 'همه دروس انتخاب‌شده از برنامه فعلی حذف می‌شوند. این عمل قابل بازگشت نیست.',
      confirmLabel: 'پاک کن',
    });
    if (ok) {
      clearDraft();
      notify('همه انتخاب‌ها پاک شد.', 'info');
    }
  };

  const columns: Column<CourseRow>[] = [
    {
      key: 'code',
      header: 'کد درس',
      width: '86px',
      render: (row) => <span className="num fw-bold">{toFa(row.course.code)}</span>,
    },
    {
      key: 'name',
      header: 'نام درس',
      render: (row) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{row.course.name}</span>
          <span className="course-name-cell__meta row-wrap gap-1">
            <Badge tone="neutral">{COURSE_KIND_LABELS[row.course.kind]}</Badge>
            <span className="num">{toFa(courseUnits(row.course))} واحد</span>
            {row.blocked && (
              <span className="badge badge--warning">
                <TriangleAlert size={11} /> پیش‌نیاز
              </span>
            )}
          </span>
        </div>
      ),
    },
    {
      key: 'time',
      header: 'زمان و گروه‌ها',
      render: (row) => (
        <div className="course-name-cell">
          <span className="t-xs">{sessionsSummary(row.offerings[0].sessions)}</span>
          <span className="course-name-cell__meta">
            {toFa(row.offerings.length)} گروه • {row.offerings[0].professor}
          </span>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'ظرفیت',
      width: '120px',
      render: (row) => {
        const percent = row.totalCapacity ? Math.round((row.totalEnrolled / row.totalCapacity) * 100) : 0;
        return (
          <div className="capacity">
            <span className="capacity__text">
              {toFa(row.totalEnrolled)} / {toFa(row.totalCapacity)}
            </span>
            <div className="progress">
              <div
                className={`progress__bar ${percent >= 100 ? 'progress__bar--danger' : percent >= 85 ? 'progress__bar--warning' : 'progress__bar--success'}`}
                style={{ width: `${Math.min(100, percent)}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'وضعیت انتخاب',
      width: '150px',
      render: (row) =>
        row.selected ? (
          <div className="stack-sm" style={{ gap: 2 }}>
            <Badge tone={row.conflict ? 'danger' : 'success'} icon={row.conflict ? <TriangleAlert size={11} /> : <Check size={11} />}>
              {row.conflict ? 'دارای تداخل' : 'انتخاب شده'}
            </Badge>
            <CodeChip code={findOffering(db.offerings, row.selected.offeringId)?.code ?? '—'} />
          </div>
        ) : (
          <Badge tone="neutral">انتخاب نشده</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'عملیات',
      width: '128px',
      align: 'end',
      render: (row) => (
        <div className="cell-actions">
          {row.selected ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => setOpenCourseId(row.course.id)}>
                تغییر گروه
              </Button>
              <IconButton
                label="حذف درس"
                size="sm"
                variant="ghost"
                icon={<Trash2 size={15} />}
                onClick={() => removeCourse(row.course)}
              />
            </>
          ) : (
            <Button
              size="sm"
              variant="primary"
              leadingIcon={<Plus size={15} />}
              onClick={() => setOpenCourseId(row.course.id)}
            >
              افزودن
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="انتخاب واحد"
        icon={<Layers3 size={26} />}
        subtitle="جستجو، انتخاب گروه و مدیریت دروس این ترم"
        actions={
          <>
            <Badge tone="primary" size="lg" icon={<CalendarDays size={13} />}>
              {term?.label}
            </Badge>
            <Button variant="ghost" onClick={() => void handleClear()} leadingIcon={<Trash2 size={15} />}>
              پاک‌سازی
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate('/courses/review')}
              trailingIcon={<ChevronLeft size={16} />}
              disabled={!draft.length}
            >
              مرور نهایی
            </Button>
          </>
        }
      >
        <div style={{ marginTop: 'var(--space-3)' }}>
          <SelectionSteps current={0} />
        </div>
      </PageHeader>

      <div className="select-grid">
        <div className="stack">
          <Card>
            <div className="stack-sm">
              <div className="toolbar-row">
                <SearchField
                  value={query}
                  onChange={setQuery}
                  placeholder="جستجوی درس، کد درس، کد ارائه، استاد یا شماره گروه…"
                  ariaLabel="جستجوی دروس"
                />
                <Toggle checked={eligibleOnly} onChange={setEligibleOnly} label="فقط دروس قابل اخذ" />
                <Toggle checked={hideFull} onChange={setHideFull} label="پنهان‌کردن ظرفیت پر" />
              </div>
              <div className="row-wrap gap-1">
                <Chip active={kindFilter === 'all'} onClick={() => setKindFilter('all')} count={rows.length}>
                  همه دروس
                </Chip>
                {COURSE_KINDS.map((kind) => (
                  <Chip
                    key={kind}
                    active={kindFilter === kind}
                    onClick={() => setKindFilter(kind)}
                    count={rows.filter((row) => row.course.kind === kind).length}
                  >
                    {COURSE_KIND_LABELS[kind]}
                  </Chip>
                ))}
              </div>
            </div>
          </Card>

          <SectionCard
            title="فهرست دروس و ارائه‌ها"
            icon={<Layers3 size={18} />}
            subtitle={`${toFa(filteredRows.length)} درس از ${toFa(rows.length)} درس قابل انتخاب`}
          >
            {filteredRows.length ? (
              <DataTable
                columns={columns}
                rows={filteredRows}
                rowKey={(row) => row.course.id}
                onRowClick={(row) => setOpenCourseId(row.course.id)}
                rowClassName={(row) => (row.selected ? 'row-selected' : undefined)}
              />
            ) : (
              <EmptyState
                icon={<Search size={26} />}
                title="درسی با این مشخصات پیدا نشد"
                description="عبارت جستجو یا فیلترها را تغییر دهید. برای جستجو می‌توانید کد ارائه یا نام استاد را هم وارد کنید."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery('');
                      setKindFilter('all');
                      setEligibleOnly(false);
                      setHideFull(false);
                    }}
                  >
                    پاک‌سازی فیلترها
                  </Button>
                }
              />
            )}
          </SectionCard>
        </div>

        <div className="stack side-sticky">
          <Card>
            <div className="row-between mb-4">
              <h2 className="card__title">
                <CheckCheck size={18} /> دروس انتخاب‌شده ({toFa(draft.length)})
              </h2>
              <Link to="/schedule" className="card__link hide-mobile">
                برنامه <ChevronLeft size={14} />
              </Link>
            </div>

            {draft.length === 0 ? (
              <p className="t-sm muted" style={{ lineHeight: 1.9 }}>
                هنوز درسی انتخاب نکرده‌اید. از فهرست دروس، گروه موردنظر را اضافه کنید.
              </p>
            ) : (
              <div className="stack-sm">
                {draft.map((item) => {
                  const course = db.courses.find((c) => c.id === item.courseId);
                  const offering = findOffering(db.offerings, item.offeringId);
                  if (!course || !offering) return null;
                  const hasConflict = conflictOfferingIds.has(offering.id);
                  return (
                    <div key={item.courseId} className="selected-item">
                      <div className="row-between">
                        <span className="t-sm fw-bold">{course.name}</span>
                        {hasConflict && <TriangleAlert size={14} color="var(--color-danger)" />}
                      </div>
                      <div className="row-wrap gap-1 mt-2">
                        <CodeChip code={offering.code} />
                        <span className="t-xs muted">{groupLabel(offering)}</span>
                        <span className="t-xs muted">• {offering.professor}</span>
                      </div>
                      <span className="t-xs faint">{sessionsSummary(offering.sessions)}</span>
                      <div className="row gap-2 mt-2">
                        <select
                          className="select select--plain grow"
                          value={offering.id}
                          onChange={(event) => {
                            const next = findOffering(db.offerings, event.target.value);
                            if (next) pickOffering(course, next);
                          }}
                          aria-label={`گروه درس ${course.name}`}
                          style={{ minHeight: 36, fontSize: 'var(--text-xs)', padding: '4px 10px' }}
                        >
                          {db.offerings
                            .filter((o) => o.courseId === course.id && o.termId === term?.id)
                            .map((o) => (
                              <option key={o.id} value={o.id}>
                                {groupLabel(o)} — {o.professor} ({toFa(o.enrolled)}/{toFa(o.capacity)})
                              </option>
                            ))}
                        </select>
                        <IconButton
                          label="حذف درس"
                          size="sm"
                          variant="ghost"
                          icon={<Trash2 size={15} />}
                          onClick={() => removeCourse(course)}
                        />
                      </div>
                      <span className="t-xs faint">
                        گروه پشتیبان: {toFa(item.backupOfferingIds.length)} انتخاب شده
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4">
              <UnitCounter
                units={units}
                min={settings.planner.minUnits}
                max={settings.planner.maxUnits}
                courseCount={draft.length}
              />
            </div>

            <Button
              block
              className="mt-4"
              trailingIcon={<Check size={17} />}
              onClick={() => navigate('/courses/review')}
              disabled={!draft.length}
            >
              ثبت نهایی انتخاب واحد
            </Button>
          </Card>

          {conflicts.length > 0 && <ConflictAlert conflicts={conflicts} compact />}

          {draft.length > 0 && (
            <Card className="hide-mobile">
              <h2 className="card__title mb-4">
                <CalendarDays size={18} /> پیش‌نمایش برنامه
              </h2>
              <WeeklyGrid entries={selectedEntries} week="odd" compact onEntryClick={() => navigate('/schedule')} />
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(openRow)}
        onClose={() => setOpenCourseId(null)}
        size="lg"
        title={openRow ? `${openRow.course.name} — کد ${toFa(openRow.course.code)}` : ''}
        subtitle={
          openRow
            ? `${toFa(courseUnits(openRow.course))} واحد • ${COURSE_KIND_LABELS[openRow.course.kind]} • ${toFa(openRow.offerings.length)} گروه`
            : undefined
        }
        footer={
          <Button variant="secondary" onClick={() => setOpenCourseId(null)}>
            بستن
          </Button>
        }
      >
        {openRow && (
          <div className="stack">
            {(() => {
              const checks = checkCourseRequirements(
                openRow.course,
                db.courses,
                passedIds,
                currentIds,
              );
              if (!checks.length) return null;
              const missing = checks.filter((check) => check.status === 'missing');
              return (
                <div className={`notice notice--${missing.length ? 'warning' : 'info'}`}>
                  <Info size={16} className="notice__icon" />
                  <div className="stack-sm" style={{ gap: 2 }}>
                    <strong>پیش‌نیاز و هم‌نیازها</strong>
                    {checks.map((check) => (
                      <span key={check.courseId} className="t-xs">
                        {check.kind === 'prerequisite' ? 'پیش‌نیاز' : 'هم‌نیاز'}: {check.courseName} —{' '}
                        {check.status === 'passed'
                          ? 'گذرانده'
                          : check.status === 'in-progress'
                            ? 'در حال اخذ'
                            : 'گذرانده نشده'}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="stack-sm">
              {openRow.offerings.map((offering) => {
                const isSelected = openRow.selected?.offeringId === offering.id;
                const isBackup = openRow.selected?.backupOfferingIds.includes(offering.id);
                const others = draft
                  .filter((item) => item.courseId !== openRow.course.id)
                  .map((item) => {
                    const otherOffering = findOffering(db.offerings, item.offeringId);
                    const otherCourse = db.courses.find((c) => c.id === item.courseId);
                    return otherOffering && otherCourse
                      ? { offering: otherOffering, courseName: otherCourse.name }
                      : null;
                  })
                  .filter((item): item is { offering: Offering; courseName: string } => Boolean(item));
                const rowConflicts = conflictsWithSelection(offering, openRow.course.name, others);
                const status = capacityStatus(offering);
                const percent = offering.capacity
                  ? Math.min(100, Math.round((offering.enrolled / offering.capacity) * 100))
                  : 100;
                return (
                  <div
                    key={offering.id}
                    className={`offering-card${isSelected ? ' is-selected' : ''}`}
                  >
                    <div className="offering-card__main">
                      <div className="row-between gap-2">
                        <span className="row gap-2">
                          <strong className="t-sm">{groupLabel(offering)}</strong>
                          <CodeChip code={offering.code} />
                        </span>
                        <span className="row gap-1">
                          {status === 'full' && <Badge tone="danger">ظرفیت تکمیل</Badge>}
                          {status === 'near' && <Badge tone="warning">ظرفیت نزدیک تکمیل</Badge>}
                          {rowConflicts.length > 0 && (
                            <Badge tone="danger" icon={<CircleAlert size={11} />}>
                              تداخل با {rowConflicts[0].b.courseName}
                            </Badge>
                          )}
                        </span>
                      </div>
                      <div className="row-wrap gap-3 t-xs muted">
                        <span>استاد: {offering.professor}</span>
                        <span>
                          <CalendarDays size={12} /> {sessionsSummary(offering.sessions)}
                        </span>
                        <span>
                          <Users size={12} /> {toFa(offering.enrolled)} از {toFa(offering.capacity)} —{' '}
                          {toFa(remainingSeats(offering))} صندلی خالی
                        </span>
                        <span>{offering.location}</span>
                      </div>
                      <div className="progress" style={{ height: 5 }}>
                        <div
                          className={`progress__bar ${percent >= 100 ? 'progress__bar--danger' : percent >= 85 ? 'progress__bar--warning' : 'progress__bar--success'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                    <div className="offering-card__actions">
                      <Button
                        size="sm"
                        variant={isSelected ? 'success-soft' : 'primary'}
                        leadingIcon={isSelected ? <Check size={15} /> : <Plus size={15} />}
                        onClick={() => pickOffering(openRow.course, offering)}
                        disabled={isSelected}
                      >
                        {isSelected ? 'انتخاب شده' : 'انتخاب این گروه'}
                      </Button>
                      <Button
                        size="sm"
                        variant={isBackup ? 'soft' : 'secondary'}
                        onClick={() => toggleBackup(openRow.course.id, offering.id)}
                        disabled={isSelected}
                      >
                        {isBackup ? 'گروه پشتیبان ✓' : 'گروه پشتیبان'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
