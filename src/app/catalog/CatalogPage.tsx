import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, ChevronLeft, Info, Layers3, Plus, Users } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Button,
  Card,
  Chip,
  DataTable,
  Modal,
  PageHeader,
  SearchField,
  SectionCard,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { CodeChip } from '@/components/domain/CodeChip';
import { COURSE_KINDS, COURSE_KIND_LABELS, type Course, type CourseKind, type Offering } from '@/lib/types';
import { capacityStatus, courseUnits, groupLabel, remainingSeats, sessionsSummary } from '@/lib/courses';
import { checkCourseRequirements } from '@/lib/prerequisites';
import { toFa } from '@/lib/toFa';

interface Row {
  course: Course;
  offerings: Offering[];
}

export function CatalogPage() {
  const { db, user, draft, addToDraft, notify } = useApp();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<CourseKind | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);

  const term = db.terms.find((item) => item.active) ?? db.terms[0];
  const chart = db.personalCharts.find((item) => item.userId === user?.id);
  const passedIds = chart?.rows.filter((row) => row.status === 'passed').map((row) => row.courseId) ?? [];
  const currentIds = chart?.rows.filter((row) => row.status === 'current').map((row) => row.courseId) ?? [];

  const rows: Row[] = useMemo(() => {
    return db.courses
      .filter((course) => course.active && (course.majorId === user?.majorId || course.majorId === '*'))
      .map((course) => ({
        course,
        offerings: db.offerings.filter(
          (offering) => offering.courseId === course.id && offering.termId === term?.id && offering.active,
        ),
      }))
      .filter((row) => row.offerings.length > 0);
  }, [db.courses, db.offerings, user?.majorId, term?.id]);

  const filtered = rows.filter((row) => {
    if (kind !== 'all' && row.course.kind !== kind) return false;
    if (!query.trim()) return true;
    const haystack = [
      row.course.name,
      row.course.code,
      ...row.offerings.flatMap((offering) => [offering.code, offering.professor, offering.location]),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  const openRow = rows.find((row) => row.course.id === openId);

  const columns: Column<Row>[] = [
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
          <span className="course-name-cell__meta">
            {COURSE_KIND_LABELS[row.course.kind]} • {toFa(courseUnits(row.course))} واحد
          </span>
        </div>
      ),
    },
    {
      key: 'requirements',
      header: 'پیش‌نیاز',
      render: (row) => {
        if (!row.course.prerequisites.length) return <span className="t-xs faint">—</span>;
        return (
          <div className="prereq-links">
            {row.course.prerequisites.map((id) => {
              const prerequisite = db.courses.find((course) => course.id === id);
              if (!prerequisite) return null;
              const satisfied = passedIds.includes(id) || currentIds.includes(id);
              return (
                <span key={id} className={`prereq-link${satisfied ? ' prereq-link--ok' : ' prereq-link--missing'}`}>
                  {prerequisite.name}
                </span>
              );
            })}
          </div>
        );
      },
    },
    {
      key: 'groups',
      header: 'گروه‌ها',
      width: '90px',
      render: (row) => <span className="num">{toFa(row.offerings.length)} گروه</span>,
    },
    {
      key: 'capacity',
      header: 'ظرفیت کل',
      width: '110px',
      render: (row) => (
        <span className="num t-xs">
          {toFa(row.offerings.reduce((sum, offering) => sum + offering.enrolled, 0))} /{' '}
          {toFa(row.offerings.reduce((sum, offering) => sum + offering.capacity, 0))}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'end',
      width: '120px',
      render: (row) => (
        <Button size="sm" variant="secondary" onClick={() => setOpenId(row.course.id)}>
          مشاهده گروه‌ها
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="دروس و ارائه‌ها"
        icon={<BookOpen size={26} />}
        subtitle="فهرست کامل دروس رشته شما با گروه‌ها، استادها و کدهای ارائه"
        actions={
          <Link to="/courses/select">
            <Button variant="primary" leadingIcon={<Layers3 size={16} />}>
              انتخاب واحد
            </Button>
          </Link>
        }
      />

      <Card>
        <div className="toolbar-row">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="جستجوی درس، کد ارائه، استاد…"
            ariaLabel="جستجوی دروس"
          />
          <div className="row-wrap gap-1">
            <Chip active={kind === 'all'} onClick={() => setKind('all')}>
              همه
            </Chip>
            {COURSE_KINDS.map((item) => (
              <Chip key={item} active={kind === item} onClick={() => setKind(item)}>
                {COURSE_KIND_LABELS[item]}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <SectionCard
        title="فهرست دروس"
        icon={<BookOpen size={18} />}
        subtitle={`${toFa(filtered.length)} درس • ترم ${term?.label}`}
      >
        <DataTable
          columns={columns}
          rows={filtered}
          rowKey={(row) => row.course.id}
          onRowClick={(row) => setOpenId(row.course.id)}
          emptyTitle="درسی یافت نشد"
          emptyDescription="عبارت جستجو یا فیلتر نوع درس را تغییر دهید."
        />
      </SectionCard>

      <Modal
        open={Boolean(openRow)}
        onClose={() => setOpenId(null)}
        size="lg"
        title={openRow?.course.name ?? ''}
        subtitle={
          openRow
            ? `کد درس ${toFa(openRow.course.code)} • ${toFa(courseUnits(openRow.course))} واحد • ${COURSE_KIND_LABELS[openRow.course.kind]}`
            : undefined
        }
        footer={
          <Button variant="secondary" onClick={() => setOpenId(null)}>
            بستن
          </Button>
        }
      >
        {openRow && (
          <div className="stack">
            {(() => {
              const checks = checkCourseRequirements(openRow.course, db.courses, passedIds, currentIds);
              if (!checks.length) return null;
              const blocked = checks.some((check) => check.status === 'missing');
              return (
                <div className={`notice notice--${blocked ? 'warning' : 'info'}`}>
                  <Info size={16} className="notice__icon" />
                  <div className="stack-sm" style={{ gap: 2 }}>
                    <strong>پیش‌نیاز و هم‌نیاز</strong>
                    {checks.map((check) => (
                      <span key={check.courseId} className="t-xs">
                        {check.courseName} —{' '}
                        {check.status === 'passed' ? 'گذرانده' : check.status === 'in-progress' ? 'در حال اخذ' : 'گذرانده نشده'}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="stack-sm">
              {openRow.offerings.map((offering) => {
                const status = capacityStatus(offering);
                const selected = draft.some((item) => item.offeringId === offering.id);
                return (
                  <div key={offering.id} className="offering-card">
                    <div className="offering-card__main">
                      <div className="row-between gap-2">
                        <span className="row gap-2">
                          <strong className="t-sm">{groupLabel(offering)}</strong>
                          <CodeChip code={offering.code} />
                        </span>
                        {status === 'full' ? (
                          <Badge tone="danger">ظرفیت تکمیل</Badge>
                        ) : status === 'near' ? (
                          <Badge tone="warning">نزدیک تکمیل</Badge>
                        ) : (
                          <Badge tone="success">ظرفیت آزاد</Badge>
                        )}
                      </div>
                      <div className="row-wrap gap-3 t-xs muted">
                        <span>{offering.professor}</span>
                        <span>
                          <CalendarDays size={12} /> {sessionsSummary(offering.sessions)}
                        </span>
                        <span>
                          <Users size={12} /> {toFa(remainingSeats(offering))} صندلی خالی از{' '}
                          {toFa(offering.capacity)}
                        </span>
                        <span>{offering.location}</span>
                      </div>
                    </div>
                    <div className="offering-card__actions">
                      <Button
                        size="sm"
                        variant={selected ? 'success-soft' : 'soft'}
                        leadingIcon={<Plus size={14} />}
                        disabled={selected}
                        onClick={() => {
                          addToDraft({ courseId: openRow.course.id, offeringId: offering.id, backupOfferingIds: [] });
                          notify(`درس «${openRow.course.name}» با کد ارائه ${offering.code} به انتخاب‌ها افزوده شد.`, 'success');
                        }}
                      >
                        {selected ? 'در انتخاب‌ها' : 'افزودن به انتخاب واحد'}
                      </Button>
                      <Link to="/courses/select">
                        <Button size="sm" variant="ghost" trailingIcon={<ChevronLeft size={14} />}>
                          انتخاب واحد
                        </Button>
                      </Link>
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
