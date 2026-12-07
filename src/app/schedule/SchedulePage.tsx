import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  Download,
  FileImage,
  FileSpreadsheet,
  Info,
  Layers3,
  List,
  MapPin,
  Printer,
  Share2,
  Table2,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Modal,
  PageHeader,
  SectionCard,
  SegmentedControl,
  SelectField,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { WeeklyGrid, DayScheduleCards } from '@/components/domain/WeeklyGrid';
import { ConflictAlert } from '@/components/domain/ConflictAlert';
import { CodeChip } from '@/components/domain/CodeChip';
import { buildEntries, totalSelectedUnits, type ScheduleEntry } from '@/lib/entries';
import { findConflicts, sessionsForWeek } from '@/lib/conflict';
import { courseUnits, sessionsSummary } from '@/lib/courses';
import { COURSE_KIND_LABELS, type CourseKind } from '@/lib/types';
import { dayLabel, toFa, timeRange, durationLabel } from '@/lib/toFa';
import { exportScheduleCsv, exportScheduleImage, printSchedule } from '@/lib/export';
import { useMediaQuery } from '@/lib/hooks';

interface ListRow {
  key: string;
  day: number;
  start: number;
  end: number;
  entry: ScheduleEntry;
}

export function SchedulePage() {
  const { db, user, draft, notify } = useApp();
  const isMobile = useMediaQuery('(max-width: 960px)');
  const [view, setView] = useState<'week' | 'list'>('week');
  const [week, setWeek] = useState<'odd' | 'even'>('odd');
  const [source, setSource] = useState<string>('draft');
  const [detail, setDetail] = useState<ScheduleEntry | null>(null);
  const [day, setDay] = useState(0);
  const [exporting, setExporting] = useState(false);

  const term = db.terms.find((item) => item.active) ?? db.terms[0];
  const myPlans = db.plans.filter((plan) => plan.ownerId === user?.id);
  const selectedPlan = myPlans.find((plan) => plan.id === source);
  const items = selectedPlan ? selectedPlan.items : draft;

  const entries = useMemo(() => buildEntries(items, db.courses, db.offerings), [items, db.courses, db.offerings]);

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

  const units = totalSelectedUnits(items, db.courses);

  const listRows: ListRow[] = useMemo(
    () =>
      entries
        .flatMap((entry) =>
          sessionsForWeek(entry.sessions, week).map((session) => ({
            key: `${entry.offering.id}-${session.day}-${session.start}`,
            day: session.day,
            start: session.start,
            end: session.end,
            entry,
          })),
        )
        .sort((a, b) => a.day - b.day || a.start - b.start),
    [entries, week],
  );

  const distribution = useMemo(() => {
    const map = new Map<CourseKind, { units: number; count: number }>();
    for (const entry of entries) {
      const current = map.get(entry.course.kind) ?? { units: 0, count: 0 };
      map.set(entry.course.kind, {
        units: current.units + courseUnits(entry.course),
        count: current.count + 1,
      });
    }
    return [...map.entries()];
  }, [entries]);

  const weekDays = [...new Set(entries.flatMap((entry) => sessionsForWeek(entry.sessions, week).map((s) => s.day)))].sort(
    (a, b) => a - b,
  );
  const allSessions = entries.flatMap((entry) => sessionsForWeek(entry.sessions, week));
  const earliest = allSessions.length ? Math.min(...allSessions.map((s) => s.start)) : 0;
  const latest = allSessions.length ? Math.max(...allSessions.map((s) => s.end)) : 0;

  const buildExportInput = () => ({
    termLabel: term?.label ?? '',
    studentName: user?.name ?? '',
    items,
    courses: db.courses,
    offerings: db.offerings,
  });

  const handleCsv = () => {
    if (!items.length) {
      notify('برنامه‌ای برای خروجی وجود ندارد.', 'warning');
      return;
    }
    exportScheduleCsv(buildExportInput());
    notify('فایل Excel (CSV) دانلود شد. فهرست کدهای ارائه نیز در آن موجود است.', 'success');
  };

  const handleImage = async () => {
    if (!items.length) {
      notify('برنامه‌ای برای خروجی وجود ندارد.', 'warning');
      return;
    }
    setExporting(true);
    try {
      await exportScheduleImage({
        title: `برنامه هفتگی — ${user?.name ?? ''}`,
        subtitle: `${term?.label ?? ''} • ${toFa(units)} واحد • ${toFa(entries.length)} درس`,
        items: entries.flatMap((entry) =>
          sessionsForWeek(entry.sessions, week).map((session) => ({
            day: session.day,
            start: session.start,
            end: session.end,
            title: entry.course.name,
            code: entry.offering.code,
            professor: entry.offering.professor,
            color: entry.course.colorIndex,
          })),
        ),
      });
      notify('تصویر برنامه هفتگی دانلود شد.', 'success');
    } catch {
      notify('ساخت تصویر ممکن نشد. از خروجی PDF استفاده کنید.', 'danger');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    const summary = [
      `برنامه هفتگی هم‌درس — ${user?.name ?? ''}`,
      ...listRows.map(
        (row) =>
          `${dayLabel(row.day)} ${timeRange(row.start, row.end)} — ${row.entry.course.name} (کد ارائه ${row.entry.offering.code})`,
      ),
    ].join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: 'برنامه هفتگی هم‌درس', text: summary });
      } else {
        await navigator.clipboard.writeText(summary);
        notify('خلاصه برنامه کپی شد و آماده اشتراک‌گذاری است.', 'success');
      }
    } catch {
      notify('اشتراک‌گذاری انجام نشد.', 'warning');
    }
  };

  const listColumns: Column<ListRow>[] = [
    {
      key: 'day',
      header: 'روز',
      width: '96px',
      render: (row) => <span className="fw-bold">{dayLabel(row.day)}</span>,
    },
    {
      key: 'time',
      header: 'ساعت',
      width: '120px',
      render: (row) => <span className="num t-xs">{timeRange(row.start, row.end)}</span>,
    },
    {
      key: 'course',
      header: 'درس',
      render: (row) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{row.entry.course.name}</span>
          <span className="course-name-cell__meta num">
            کد درس {toFa(row.entry.course.code)} • گروه {toFa(row.entry.offering.group)}
          </span>
        </div>
      ),
    },
    {
      key: 'code',
      header: 'کد ارائه',
      width: '140px',
      render: (row) => <CodeChip code={row.entry.offering.code} label="کد" />,
    },
    {
      key: 'professor',
      header: 'استاد',
      render: (row) => <span className="t-xs">{row.entry.offering.professor}</span>,
    },
    {
      key: 'location',
      header: 'مکان',
      render: (row) => <span className="t-xs">{row.entry.offering.location}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'end',
      render: (row) => (
        <Button size="sm" variant="ghost" onClick={() => setDetail(row.entry)}>
          جزئیات
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="برنامه هفتگی"
        icon={<CalendarDays size={26} />}
        subtitle="نمایش کلاس‌های انتخاب‌شده در طول هفته"
        actions={
          <>
            <Button variant="secondary" leadingIcon={<Printer size={16} />} onClick={printSchedule} className="hide-mobile">
              چاپ
            </Button>
            <Button variant="secondary" leadingIcon={<Share2 size={16} />} onClick={() => void handleShare()}>
              اشتراک‌گذاری
            </Button>
            <Button
              variant="secondary"
              leadingIcon={<FileImage size={16} />}
              loading={exporting}
              onClick={() => void handleImage()}
            >
              تصویر
            </Button>
            <Button variant="primary" leadingIcon={<FileSpreadsheet size={16} />} onClick={handleCsv}>
              خروجی Excel
            </Button>
          </>
        }
      />

      <Card>
        <div className="toolbar-row">
          <div className="row gap-2">
            <SelectField
              label="ترم"
              value={term?.id ?? ''}
              onChange={() => undefined}
              disabled
              wrapClassName="hide-mobile"
            >
              <option value={term?.id}>{term?.label}</option>
            </SelectField>
            {myPlans.length > 0 && (
              <SelectField
                label="برنامه نمایش‌داده‌شده"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                wrapClassName="hide-mobile"
              >
                <option value="draft">انتخاب فعلی (پیش‌نویس)</option>
                {myPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </SelectField>
            )}
          </div>
          <div className="grow" />
          <SegmentedControl
            items={[
              { id: 'week', label: 'هفتگی', icon: <Table2 size={15} /> },
              { id: 'list', label: 'لیستی', icon: <List size={15} /> },
            ]}
            value={view}
            onChange={(value) => setView(value as 'week' | 'list')}
            ariaLabel="نوع نمایش"
          />
          <SegmentedControl
            items={[
              { id: 'odd', label: 'هفته فرد' },
              { id: 'even', label: 'هفته زوج' },
            ]}
            value={week}
            onChange={(value) => setWeek(value as 'odd' | 'even')}
            ariaLabel="انتخاب هفته"
          />
          <Button variant="soft" leadingIcon={<Download size={15} />} onClick={printSchedule} className="hide-mobile">
            PDF
          </Button>
        </div>
      </Card>

      {conflicts.length > 0 && <ConflictAlert conflicts={conflicts} />}

      {!entries.length ? (
        <Card>
          <EmptyState
            icon={<CalendarDays size={26} />}
            title="برنامه‌ای برای نمایش وجود ندارد"
            description="ابتدا دروس خود را در بخش انتخاب واحد اضافه کنید یا یک برنامه ذخیره‌شده انتخاب کنید."
            action={
              <Link to="/courses/select">
                <Button variant="primary">رفتن به انتخاب واحد</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="print-area">
          <Card>
            <div className="card__head">
              <div>
                <h2 className="card__title">
                  <CalendarDays size={18} /> برنامه {week === 'odd' ? 'هفته فرد' : 'هفته زوج'}
                </h2>
                <p className="card__sub">
                  {selectedPlan ? selectedPlan.name : 'انتخاب فعلی'} • {term?.label} • {toFa(units)} واحد
                </p>
              </div>
              <Badge tone={conflicts.length ? 'danger' : 'success'} icon={conflicts.length ? <TriangleAlert size={11} /> : undefined}>
                {conflicts.length ? `${toFa(conflicts.length)} تداخل` : 'بدون تداخل'}
              </Badge>
            </div>

            {view === 'week' ? (
              isMobile ? (
                <div className="stack">
                  <div className="day-picker">
                    {[0, 1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={`day-picker__item${day === value ? ' is-active' : ''}`}
                        onClick={() => setDay(value)}
                      >
                        {dayLabel(value)}
                      </button>
                    ))}
                  </div>
                  <DayScheduleCards entries={entries} week={week} day={day} onEntryClick={setDetail} />
                </div>
              ) : (
                <WeeklyGrid entries={entries} week={week} onEntryClick={setDetail} />
              )
            ) : (
              <DataTable columns={listColumns} rows={listRows} rowKey={(row) => row.key} />
            )}
          </Card>
        </div>
      )}

      <div className="stat-grid stat-grid--3">
        <SectionCard title="مشخصات برنامه" icon={<Info size={18} />}>
          <div className="status-table">
            <div className="status-row">
              <span className="muted">تعداد دروس</span>
              <span className="status-row__value">{toFa(entries.length)}</span>
            </div>
            <div className="status-row">
              <span className="muted">مجموع واحدها</span>
              <span className="status-row__value">{toFa(units)} واحد</span>
            </div>
            <div className="status-row">
              <span className="muted">تعداد روزهای حضور</span>
              <span className="status-row__value">{toFa(weekDays.length)} روز</span>
            </div>
            <div className="status-row">
              <span className="muted">بازه زمانی کلاس‌ها</span>
              <span className="status-row__value num">
                {allSessions.length ? `${timeRange(earliest, latest)}` : '—'}
              </span>
            </div>
            <div className="status-row">
              <span className="muted">روزهای آزاد</span>
              <span className="status-row__value">{toFa(6 - weekDays.length)} روز</span>
            </div>
            <div className="status-row">
              <span className="muted">مجموع فاصله خالی</span>
              <span className="status-row__value">
                {listRows.length ? durationLabel(
                  // محاسبه فاصله‌ها ساده از روی لیست روزانه
                  [0, 1, 2, 3, 4, 5].reduce((sum, currentDay) => {
                    const dayItems = listRows.filter((row) => row.day === currentDay).sort((a, b) => a.start - b.start);
                    let gap = 0;
                    for (let index = 1; index < dayItems.length; index += 1) {
                      gap += Math.max(0, dayItems[index].start - dayItems[index - 1].end);
                    }
                    return sum + gap;
                  }, 0),
                ) : '—'}
              </span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="توزیع واحدها" icon={<Layers3 size={18} />}>
          <div className="ring-card">
            <div className="ring" style={{ ['--ring-value' as string]: 100, ['--ring-color' as string]: 'var(--color-primary)' }}>
              <div className="ring__inner">
                <span className="ring__value num">{toFa(units)}</span>
                <span className="ring__label">واحد</span>
              </div>
            </div>
            <div className="legend">
              {distribution.map(([kind, value], index) => (
                <div key={kind} className="legend__item">
                  <span className="legend__dot" style={{ background: `var(--course-${index + 1}-bar)` }} />
                  <span>{COURSE_KIND_LABELS[kind]}</span>
                  <span className="legend__value">{toFa(value.units)} واحد</span>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="دروس این برنامه" icon={<Layers3 size={18} />}>
          <div className="stack-sm">
            {entries.map((entry) => (
              <div key={entry.offering.id} className="row-between gap-2">
                <button
                  type="button"
                  className="t-sm fw-bold"
                  style={{ textAlign: 'start', color: 'var(--color-text)' }}
                  onClick={() => setDetail(entry)}
                >
                  {entry.course.name}
                </button>
                <CodeChip code={entry.offering.code} />
              </div>
            ))}
          </div>
          <p className="t-xs muted mt-4">
            کد ارائه را برای انتخاب سریع در سامانه دانشگاه استفاده کنید.
          </p>
          <Link to="/courses/review" className="card__link mt-2" style={{ paddingInline: 0 }}>
            مرور نهایی <ChevronLeft size={14} />
          </Link>
        </SectionCard>
      </div>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.course.name ?? ''}
        subtitle={detail ? `کد درس ${toFa(detail.course.code)} • ${toFa(courseUnits(detail.course))} واحد` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDetail(null)}>
              بستن
            </Button>
            <Link to="/courses/select">
              <Button variant="primary">ویرایش در انتخاب واحد</Button>
            </Link>
          </>
        }
      >
        {detail && (
          <div className="stack">
            <div className="row-wrap gap-2">
              <CodeChip code={detail.offering.code} label="کد ارائه" />
              <Badge tone="primary">گروه {toFa(detail.offering.group)}</Badge>
              <Badge tone="neutral">{COURSE_KIND_LABELS[detail.course.kind]}</Badge>
              {detail.conflict && (
                <Badge tone="danger" icon={<TriangleAlert size={11} />}>
                  تداخل زمانی
                </Badge>
              )}
            </div>
            <div className="stack-sm">
              <div className="row gap-2 t-sm">
                <UserRound size={15} className="muted" /> {detail.offering.professor}
              </div>
              <div className="row gap-2 t-sm">
                <MapPin size={15} className="muted" /> {detail.offering.location}
              </div>
              <div className="row gap-2 t-sm">
                <CalendarDays size={15} className="muted" /> {sessionsSummary(detail.offering.sessions)}
              </div>
              <div className="row gap-2 t-sm">
                <Layers3 size={15} className="muted" /> ظرفیت: {toFa(detail.offering.enrolled)} از{' '}
                {toFa(detail.offering.capacity)}
              </div>
            </div>
            <div className="notice notice--info">
              <Info size={16} className="notice__icon" />
              <span>
                برای انتخاب این درس در سامانه دانشگاه، کد ارائه {detail.offering.code} و گروه{' '}
                {toFa(detail.offering.group)} را وارد کنید.
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
