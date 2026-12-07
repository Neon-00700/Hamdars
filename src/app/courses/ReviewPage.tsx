import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  CircleAlert,
  ClipboardCopy,
  ClipboardList,
  Layers3,
  Save,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataTable,
  EmptyState,
  Modal,
  PageHeader,
  SectionCard,
  StatusBadge,
  TextField,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { SelectionSteps } from '@/components/domain/SelectionSteps';
import { ConflictAlert } from '@/components/domain/ConflictAlert';
import { UnitCounter } from '@/components/domain/UnitCounter';
import { CodeChip } from '@/components/domain/CodeChip';
import { capacityStatus, courseUnits, findOffering, sessionsSummary } from '@/lib/courses';
import { checkCourseRequirements } from '@/lib/prerequisites';
import { findConflicts } from '@/lib/conflict';
import { buildEntries, totalSelectedUnits } from '@/lib/entries';
import { toFa } from '@/lib/toFa';
import type { Course, Selection } from '@/lib/types';

interface ReviewRow {
  selection: Selection;
  course: Course;
  offeringCode: string;
  professor: string;
  group: number;
  sessions: string;
  capacity: 'open' | 'near' | 'full';
  conflicts: number;
  missingPrereq: string[];
}

export function ReviewPage() {
  const { db, user, draft, settings, removeFromDraft, saveDraftAsPlan, notify } = useApp();
  const navigate = useNavigate();
  const [saveOpen, setSaveOpen] = useState(false);
  const [planName, setPlanName] = useState(`برنامه ترم ${db.terms.find((t) => t.active)?.label.split(' ')[0] ?? ''}`);
  const [ackConflict, setAckConflict] = useState(false);
  const [saving, setSaving] = useState(false);

  const term = db.terms.find((item) => item.active) ?? db.terms[0];
  const chart = db.personalCharts.find((item) => item.userId === user?.id);
  const passedIds = chart?.rows.filter((row) => row.status === 'passed').map((row) => row.courseId) ?? [];
  const currentIds = chart?.rows.filter((row) => row.status === 'current').map((row) => row.courseId) ?? [];

  const entries = useMemo(() => buildEntries(draft, db.courses, db.offerings), [draft, db.courses, db.offerings]);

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

  const rows: ReviewRow[] = useMemo(
    () =>
      draft
        .map((selection) => {
          const course = db.courses.find((item) => item.id === selection.courseId);
          const offering = findOffering(db.offerings, selection.offeringId);
          if (!course || !offering) return null;
          const checks = checkCourseRequirements(course, db.courses, passedIds, currentIds);
          return {
            selection,
            course,
            offeringCode: offering.code,
            professor: offering.professor,
            group: offering.group,
            sessions: sessionsSummary(offering.sessions),
            capacity: capacityStatus(offering),
            conflicts: conflicts.filter(
              (conflict) =>
                conflict.a.offeringId === offering.id || conflict.b.offeringId === offering.id,
            ).length,
            missingPrereq: checks
              .filter((check) => check.status === 'missing')
              .map((check) => check.courseName),
          };
        })
        .filter((row): row is ReviewRow => Boolean(row)),
    [draft, db.courses, db.offerings, passedIds, currentIds, conflicts],
  );

  const units = totalSelectedUnits(draft, db.courses);
  const inRange = units >= settings.planner.minUnits && units <= settings.planner.maxUnits;
  const missingBackups = draft.filter((item) => item.backupOfferingIds.length === 0);
  const prereqIssues = rows.filter((row) => row.missingPrereq.length > 0);
  const fullOffers = rows.filter((row) => row.capacity === 'full');

  const copyAllCodes = async () => {
    const text = rows.map((row) => row.offeringCode).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify('کدهای ارائه کپی شدند؛ آماده ثبت در سامانه دانشگاه.', 'success');
    } catch {
      notify('کپی خودکار ممکن نشد. کدها را دستی بردارید.', 'warning');
    }
  };

  const handleSave = () => {
    if (!planName.trim()) {
      notify('نام برنامه را وارد کنید.', 'danger');
      return;
    }
    setSaving(true);
    const plan = saveDraftAsPlan(planName.trim());
    setSaving(false);
    if (plan) {
      setSaveOpen(false);
      notify('برنامه با موفقیت ذخیره شد. کدهای ارائه آماده ثبت هستند.', 'success');
      navigate('/schedule');
    } else {
      notify('ذخیره برنامه ناموفق بود.', 'danger');
    }
  };

  const columns: Column<ReviewRow>[] = [
    {
      key: 'course',
      header: 'درس',
      render: (row) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{row.course.name}</span>
          <span className="course-name-cell__meta num">
            کد درس {toFa(row.course.code)} • {toFa(courseUnits(row.course))} واحد
          </span>
        </div>
      ),
    },
    {
      key: 'offering',
      header: 'کد ارائه',
      width: '140px',
      render: (row) => (
        <div className="stack-sm" style={{ gap: 2 }}>
          <CodeChip code={row.offeringCode} label="کد" />
          <span className="t-xs faint">گروه {toFa(row.group)}</span>
        </div>
      ),
    },
    {
      key: 'time',
      header: 'زمان و استاد',
      render: (row) => (
        <div className="course-name-cell">
          <span className="t-xs">{row.sessions}</span>
          <span className="course-name-cell__meta">{row.professor}</span>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'ظرفیت',
      width: '110px',
      render: (row) => (
        <StatusBadge
          status={row.capacity}
          label={row.capacity === 'full' ? 'تکمیل' : row.capacity === 'near' ? 'نزدیک تکمیل' : 'آزاد'}
        />
      ),
    },
    {
      key: 'status',
      header: 'هشدارها',
      width: '150px',
      render: (row) =>
        row.conflicts > 0 || row.missingPrereq.length > 0 ? (
          <div className="stack-sm" style={{ gap: 3 }}>
            {row.conflicts > 0 && (
              <Badge tone="danger" icon={<TriangleAlert size={11} />}>
                {toFa(row.conflicts)} تداخل
              </Badge>
            )}
            {row.missingPrereq.length > 0 && (
              <Badge tone="warning" icon={<CircleAlert size={11} />}>
                پیش‌نیاز: {row.missingPrereq.join('، ')}
              </Badge>
            )}
          </div>
        ) : (
          <Badge tone="success" icon={<Check size={11} />}>
            بدون مشکل
          </Badge>
        ),
    },
    {
      key: 'actions',
      header: '',
      width: '60px',
      align: 'end',
      render: (row) => (
        <button
          type="button"
          className="icon-mini icon-mini--danger"
          onClick={() => removeFromDraft(row.course.id)}
          aria-label={`حذف ${row.course.name}`}
          title="حذف از برنامه"
        >
          <Trash2 size={14} />
        </button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="مرور نهایی انتخاب واحد"
        icon={<ClipboardList size={26} />}
        subtitle="پیش از ذخیره برنامه، دروس، کدهای ارائه و هشدارها را بررسی کنید"
        actions={
          <>
            <Link to="/courses/select">
              <Button variant="secondary">برگشت و ویرایش</Button>
            </Link>
            <Button
              variant="primary"
              leadingIcon={<Save size={16} />}
              onClick={() => setSaveOpen(true)}
              disabled={!draft.length}
            >
              تأیید و ذخیره برنامه
            </Button>
          </>
        }
      >
        <div style={{ marginTop: 'var(--space-3)' }}>
          <SelectionSteps current={1} />
        </div>
      </PageHeader>

      {!draft.length ? (
        <Card>
          <EmptyState
            icon={<Layers3 size={26} />}
            title="برنامه‌ای برای مرور وجود ندارد"
            description="ابتدا از بخش انتخاب واحد، دروس و گروه‌های موردنظر را اضافه کنید."
            action={
              <Link to="/courses/select">
                <Button variant="primary">رفتن به انتخاب واحد</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="review-grid">
          <div className="stack">
            {conflicts.length > 0 && <ConflictAlert conflicts={conflicts} />}
            <SectionCard
              title="دروس این برنامه"
              icon={<Layers3 size={18} />}
              subtitle={`${toFa(rows.length)} درس • ${toFa(units)} واحد • ${term?.label ?? ''}`}
              action={
                <Button variant="soft" size="sm" leadingIcon={<ClipboardCopy size={15} />} onClick={() => void copyAllCodes()}>
                  کپی همه کدها
                </Button>
              }
            >
              <DataTable columns={columns} rows={rows} rowKey={(row) => row.course.id} />
            </SectionCard>

            <SectionCard title="گروه‌های پشتیبان" icon={<Check size={18} />} subtitle="در صورت تکمیل ظرفیت، از این گروه‌ها استفاده کنید">
              <div className="stack-sm">
                {draft.map((item) => {
                  const course = db.courses.find((c) => c.id === item.courseId);
                  if (!course) return null;
                  return (
                    <div key={item.courseId} className="row-between gap-2" style={{ flexWrap: 'wrap' }}>
                      <span className="t-sm fw-bold">{course.name}</span>
                      <span className="row-wrap gap-1">
                        {item.backupOfferingIds.length ? (
                          item.backupOfferingIds.map((id) => {
                            const offering = findOffering(db.offerings, id);
                            return offering ? <CodeChip key={id} code={offering.code} label="پشتیبان" /> : null;
                          })
                        ) : (
                          <span className="t-xs faint">گروه پشتیبان انتخاب نشده</span>
                        )}
                        <Link to="/courses/select" className="card__link">
                          ویرایش <ChevronLeft size={13} />
                        </Link>
                      </span>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          </div>

          <div className="stack">
            <Card>
              <h2 className="card__title mb-4">
                <ClipboardList size={18} /> جمع‌بندی برنامه
              </h2>
              <UnitCounter
                units={units}
                min={settings.planner.minUnits}
                max={settings.planner.maxUnits}
                courseCount={draft.length}
              />
              <div className="checklist mt-4">
                <div className={`checklist__item ${conflicts.length ? 'is-bad' : 'is-ok'}`}>
                  {conflicts.length ? <TriangleAlert size={14} /> : <Check size={14} />}
                  <span>
                    {conflicts.length
                      ? `${toFa(conflicts.length)} تداخل زمانی`
                      : 'بدون تداخل زمانی'}
                  </span>
                </div>
                <div className={`checklist__item ${prereqIssues.length ? 'is-warn' : 'is-ok'}`}>
                  {prereqIssues.length ? <CircleAlert size={14} /> : <Check size={14} />}
                  <span>
                    {prereqIssues.length
                      ? `${toFa(prereqIssues.length)} درس با پیش‌نیاز گذرانده‌نشده`
                      : 'پیش‌نیازها تأیید شد'}
                  </span>
                </div>
                <div className={`checklist__item ${missingBackups.length ? 'is-warn' : 'is-ok'}`}>
                  {missingBackups.length ? <CircleAlert size={14} /> : <Check size={14} />}
                  <span>
                    {missingBackups.length
                      ? `${toFa(missingBackups.length)} درس بدون گروه پشتیبان`
                      : 'همه دروس گروه پشتیبان دارند'}
                  </span>
                </div>
                <div className={`checklist__item ${fullOffers.length ? 'is-warn' : 'is-ok'}`}>
                  {fullOffers.length ? <CircleAlert size={14} /> : <Check size={14} />}
                  <span>
                    {fullOffers.length
                      ? `${toFa(fullOffers.length)} گروه با ظرفیت تکمیل`
                      : 'ظرفیت همه گروه‌ها آزاد است'}
                  </span>
                </div>
                <div className={`checklist__item ${inRange ? 'is-ok' : 'is-warn'}`}>
                  {inRange ? <Check size={14} /> : <CircleAlert size={14} />}
                  <span>
                    {inRange
                      ? 'تعداد واحدها در محدوده مجاز است'
                      : `تعداد واحدها خارج از محدوده ${toFa(settings.planner.minUnits)} تا ${toFa(settings.planner.maxUnits)} است`}
                  </span>
                </div>
              </div>
              <Button block className="mt-4" leadingIcon={<Save size={16} />} onClick={() => setSaveOpen(true)}>
                تأیید و ذخیره برنامه
              </Button>
            </Card>

            <Card>
              <h2 className="card__title mb-4">
                <CalendarDays size={18} /> کدهای ارائه شما
              </h2>
              <div className="row-wrap gap-2">
                {rows.map((row) => (
                  <CodeChip key={row.course.id} code={row.offeringCode} label={row.course.name} />
                ))}
              </div>
              <p className="t-xs muted mt-4" style={{ lineHeight: 1.9 }}>
                هم‌درس انتخاب واحد را در سامانه دانشگاه انجام نمی‌دهد؛ این کدها را در سامانه انتخاب
                واحد دانشگاه وارد کنید.
              </p>
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="ذخیره برنامه انتخاب واحد"
        subtitle="این برنامه در بخش برنامه‌های جایگزین نیز قابل مشاهده است"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSaveOpen(false)}>
              انصراف
            </Button>
            <Button
              variant="primary"
              loading={saving}
              onClick={handleSave}
              disabled={conflicts.length > 0 && !ackConflict}
            >
              ذخیره برنامه
            </Button>
          </>
        }
      >
        <div className="stack">
          <TextField
            label="نام برنامه"
            value={planName}
            onChange={(event) => setPlanName(event.target.value)}
            hint="مثال: برنامه اصلی ترم، برنامه بدون پنجشنبه"
            required
          />
          <div className="mini-stats">
            <div className="mini-stat">
              <span className="mini-stat__label">تعداد دروس</span>
              <span className="mini-stat__value num">{toFa(draft.length)}</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat__label">مجموع واحد</span>
              <span className="mini-stat__value num">{toFa(units)}</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat__label">تداخل</span>
              <span className="mini-stat__value num">{toFa(conflicts.length)}</span>
            </div>
          </div>
          {conflicts.length > 0 && (
            <div className="stack-sm">
              <div className="notice notice--warning">
                <TriangleAlert size={16} className="notice__icon" />
                <span>
                  این برنامه {toFa(conflicts.length)} تداخل زمانی دارد. برای رفع تداخل به مرحله
                  انتخاب دروس برگردید یا با آگاهی از تداخل ذخیره کنید.
                </span>
              </div>
              <Checkbox
                checked={ackConflict}
                onChange={setAckConflict}
                label="با وجود تداخل زمانی، برنامه را ذخیره کن."
              />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
