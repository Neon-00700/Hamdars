import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Download,
  Layers3,
  Pencil,
  Plus,
  Save,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  IconButton,
  Modal,
  PageHeader,
  SearchField,
  SectionCard,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { uid } from '@/lib/id';
import { DAY_NAMES, PARITY_LABELS, type Offering, type Parity, type Session } from '@/lib/types';
import { capacityStatus, sessionsSummary } from '@/lib/courses';
import { minutesToTime, parseTime, toFa } from '@/lib/toFa';
import { offeringImportTemplate, download } from '@/lib/export';
import { parseOfferingsCsv, type OfferingImportError } from '@/lib/import';

interface SessionForm {
  day: number;
  start: string;
  end: string;
  parity: Parity;
  location: string;
}

interface OfferingForm {
  id: string;
  courseId: string;
  code: string;
  group: number;
  professor: string;
  termId: string;
  capacity: number;
  enrolled: number;
  location: string;
  active: boolean;
  sessions: SessionForm[];
}

export function OfferingsAdminPage() {
  const { db, upsertOffering, bulkUpsertOfferings, deleteOffering, notify, confirm } = useApp();
  const [search, setSearch] = useState('');
  const [termFilter, setTermFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [form, setForm] = useState<OfferingForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState<{
    validCount: number;
    errors: OfferingImportError[];
    parsed: Offering[];
  } | null>(null);

  const term = db.terms.find((item) => item.active) ?? db.terms[0];
  const courseName = (id: string) => db.courses.find((course) => course.id === id)?.name ?? '—';

  const rows = useMemo(
    () =>
      db.offerings.filter((offering) => {
        if (termFilter !== 'all' && offering.termId !== termFilter) return false;
        if (courseFilter !== 'all' && offering.courseId !== courseFilter) return false;
        if (!search.trim()) return true;
        const haystack = [
          offering.code,
          offering.professor,
          offering.location,
          courseName(offering.courseId),
          db.courses.find((course) => course.id === offering.courseId)?.code ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(search.trim().toLowerCase());
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db.offerings, db.courses, termFilter, courseFilter, search],
  );

  const startCreate = () => {
    setForm({
      id: uid('offering'),
      courseId: db.courses[0]?.id ?? '',
      code: '',
      group: 1,
      professor: '',
      termId: term?.id ?? '',
      capacity: 30,
      enrolled: 0,
      location: '',
      active: true,
      sessions: [{ day: 0, start: '08:00', end: '10:00', parity: 'all', location: '' }],
    });
    setErrors({});
  };

  const startEdit = (offering: Offering) => {
    setForm({
      id: offering.id,
      courseId: offering.courseId,
      code: offering.code,
      group: offering.group,
      professor: offering.professor,
      termId: offering.termId,
      capacity: offering.capacity,
      enrolled: offering.enrolled,
      location: offering.location,
      active: offering.active,
      sessions: offering.sessions.map((session) => ({
        day: session.day,
        start: minutesToTime(session.start, true).padStart(4, '0'),
        end: minutesToTime(session.end, true).padStart(4, '0'),
        parity: session.parity,
        location: session.location ?? '',
      })),
    });
    setErrors({});
  };

  const save = () => {
    if (!form) return;
    const next: Record<string, string> = {};
    if (!form.courseId) next.courseId = 'درس را انتخاب کنید.';
    if (!/^\d{3,8}$/.test(form.code.trim())) next.code = 'کد ارائه باید ۳ تا ۸ رقم باشد.';
    if (db.offerings.some((offering) => offering.code === form.code.trim() && offering.id !== form.id)) {
      next.code = 'این کد ارائه قبلاً ثبت شده است.';
    }
    if (!form.professor.trim()) next.professor = 'نام استاد را وارد کنید.';
    if (form.capacity < 1) next.capacity = 'ظرفیت باید حداقل ۱ باشد.';
    if (form.enrolled > form.capacity) next.enrolled = 'ثبت‌نام نمی‌تواند از ظرفیت بیشتر باشد.';

    const sessions: Session[] = [];
    for (const session of form.sessions) {
      const start = parseTime(session.start);
      const end = parseTime(session.end);
      if (start === null || end === null || start >= end) {
        next.sessions = 'ساعت جلسات معتبر نیست؛ شروع باید قبل از پایان باشد.';
        break;
      }
      sessions.push({
        day: session.day,
        start,
        end,
        parity: session.parity,
        location: session.location || undefined,
      });
    }
    if (!sessions.length && !next.sessions) next.sessions = 'حداقل یک جلسه کلاس لازم است.';

    setErrors(next);
    if (Object.keys(next).length) return;

    upsertOffering({
      id: form.id,
      courseId: form.courseId,
      code: form.code.trim(),
      group: Number(form.group),
      professor: form.professor.trim(),
      termId: form.termId || term?.id || '1403-2',
      capacity: Number(form.capacity),
      enrolled: Number(form.enrolled),
      location: form.location.trim() || '—',
      active: form.active,
      sessions,
    });
    notify('کد ارائه ذخیره شد.', 'success');
    setForm(null);
  };

  const handleDelete = async (offering: Offering) => {
    const ok = await confirm({
      title: 'حذف کد ارائه',
      message: `کد ارائه ${offering.code} (${courseName(offering.courseId)}) حذف می‌شود و از برنامه‌های ذخیره‌شده برداشته می‌شود.`,
      confirmLabel: 'حذف',
    });
    if (ok) {
      deleteOffering(offering.id);
      notify('کد ارائه حذف شد.', 'info');
    }
  };

  const runImportCheck = () => {
    const result = parseOfferingsCsv(importText, {
      courses: db.courses,
      existingOfferings: db.offerings,
      defaultTermId: term?.id ?? '1403-2',
    });
    setImportResult({ validCount: result.valid.length, errors: result.errors, parsed: result.valid });
  };

  const commitImport = () => {
    if (!importResult?.parsed.length) return;
    bulkUpsertOfferings(importResult.parsed);
    notify(`${toFa(importResult.parsed.length)} کد ارائه وارد شد.`, 'success');
    setImportOpen(false);
    setImportText('');
    setImportResult(null);
  };

  const columns: Column<Offering>[] = [
    {
      key: 'code',
      header: 'کد ارائه',
      width: '100px',
      render: (offering) => <span className="num fw-bold">{toFa(offering.code)}</span>,
    },
    {
      key: 'course',
      header: 'درس و گروه',
      render: (offering) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{courseName(offering.courseId)}</span>
          <span className="course-name-cell__meta">
            گروه {toFa(offering.group)} • {offering.professor}
          </span>
        </div>
      ),
    },
    {
      key: 'time',
      header: 'زمان',
      render: (offering) => <span className="t-xs">{sessionsSummary(offering.sessions)}</span>,
    },
    {
      key: 'capacity',
      header: 'ظرفیت',
      width: '110px',
      render: (offering) => {
        const status = capacityStatus(offering);
        return (
          <div className="course-name-cell">
            <span className="num t-xs">
              {toFa(offering.enrolled)} / {toFa(offering.capacity)}
            </span>
            <Badge tone={status === 'full' ? 'danger' : status === 'near' ? 'warning' : 'success'}>
              {status === 'full' ? 'تکمیل' : status === 'near' ? 'نزدیک تکمیل' : 'آزاد'}
            </Badge>
          </div>
        );
      },
    },
    {
      key: 'term',
      header: 'ترم',
      width: '110px',
      render: (offering) => (
        <span className="t-xs">{db.terms.find((item) => item.id === offering.termId)?.label ?? offering.termId}</span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: '86px',
      render: (offering) =>
        offering.active ? <Badge tone="success">فعال</Badge> : <Badge tone="neutral">غیرفعال</Badge>,
    },
    {
      key: 'actions',
      header: 'عملیات',
      align: 'end',
      width: '110px',
      render: (offering) => (
        <div className="cell-actions">
          <IconButton label="ویرایش" size="sm" variant="ghost" icon={<Pencil size={15} />} onClick={() => startEdit(offering)} />
          <IconButton label="حذف" size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => void handleDelete(offering)} />
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="مدیریت کدهای ارائه"
        icon={<Layers3 size={26} />}
        subtitle="ثبت کد ارائه، گروه، استاد، ظرفیت، زمان و مکان کلاس"
        actions={
          <>
            <Button variant="secondary" leadingIcon={<Upload size={16} />} onClick={() => setImportOpen(true)}>
              ورود گروهی Excel
            </Button>
            <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={startCreate}>
              کد ارائه جدید
            </Button>
          </>
        }
      />

      <SectionCard
        title="فهرست ارائه‌ها"
        icon={<Layers3 size={18} />}
        subtitle={`${toFa(rows.length)} ارائه از ${toFa(db.offerings.length)}`}
        action={
          <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
            <SearchField value={search} onChange={setSearch} placeholder="جستجوی کد ارائه، درس، استاد…" />
            <SelectField label="ترم" value={termFilter} onChange={(event) => setTermFilter(event.target.value)}>
              <option value="all">همه ترم‌ها</option>
              {db.terms.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </SelectField>
            <SelectField label="درس" value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}>
              <option value="all">همه دروس</option>
              {db.courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </SelectField>
          </div>
        }
      >
        <DataTable columns={columns} rows={rows} rowKey={(offering) => offering.id} emptyTitle="ارائه‌ای یافت نشد" />
      </SectionCard>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        size="lg"
        title={form && db.offerings.some((offering) => offering.id === form.id) ? 'ویرایش کد ارائه' : 'ثبت کد ارائه جدید'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)}>
              انصراف
            </Button>
            <Button variant="primary" leadingIcon={<Save size={16} />} onClick={save}>
              ذخیره ارائه
            </Button>
          </>
        }
      >
        {form && (
          <div className="stack">
            <div className="form-grid">
              <SelectField
                label="درس"
                value={form.courseId}
                onChange={(event) => setForm({ ...form, courseId: event.target.value })}
                error={errors.courseId}
                required
              >
                {db.courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name} ({course.code})
                  </option>
                ))}
              </SelectField>
              <TextField
                label="کد ارائه"
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value })}
                error={errors.code}
                inputMode="numeric"
                placeholder="مثال: 10414"
                required
              />
              <TextField
                label="شماره گروه"
                type="number"
                min={1}
                value={form.group}
                onChange={(event) => setForm({ ...form, group: Number(event.target.value) })}
              />
              <TextField
                label="نام استاد"
                value={form.professor}
                onChange={(event) => setForm({ ...form, professor: event.target.value })}
                error={errors.professor}
                required
              />
              <SelectField
                label="ترم"
                value={form.termId}
                onChange={(event) => setForm({ ...form, termId: event.target.value })}
              >
                {db.terms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </SelectField>
              <TextField
                label="مکان کلاس"
                value={form.location}
                onChange={(event) => setForm({ ...form, location: event.target.value })}
                placeholder="مثال: کلاس ۲۱۰"
              />
              <TextField
                label="ظرفیت"
                type="number"
                min={1}
                value={form.capacity}
                onChange={(event) => setForm({ ...form, capacity: Number(event.target.value) })}
                error={errors.capacity}
              />
              <TextField
                label="تعداد ثبت‌نام"
                type="number"
                min={0}
                value={form.enrolled}
                onChange={(event) => setForm({ ...form, enrolled: Number(event.target.value) })}
                error={errors.enrolled}
              />
            </div>

            <div className="stack-sm">
              <div className="row-between">
                <span className="field__label">جلسات کلاس</span>
                <Button
                  size="sm"
                  variant="soft"
                  leadingIcon={<Plus size={14} />}
                  onClick={() =>
                    setForm({
                      ...form,
                      sessions: [
                        ...form.sessions,
                        { day: 0, start: '08:00', end: '10:00', parity: 'all', location: '' },
                      ],
                    })
                  }
                >
                  افزودن جلسه
                </Button>
              </div>
              {errors.sessions && <span className="field__error">{errors.sessions}</span>}
              {form.sessions.map((session, index) => (
                <div key={index} className="offering-card" style={{ padding: 'var(--space-3)' }}>
                  <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
                    <SelectField
                      label="روز"
                      value={String(session.day)}
                      onChange={(event) => {
                        const sessions = [...form.sessions];
                        sessions[index] = { ...session, day: Number(event.target.value) };
                        setForm({ ...form, sessions });
                      }}
                    >
                      {DAY_NAMES.slice(0, 6).map((day, dayIndex) => (
                        <option key={day} value={dayIndex}>
                          {day}
                        </option>
                      ))}
                    </SelectField>
                    <TextField
                      label="شروع"
                      type="time"
                      step={1800}
                      value={session.start}
                      onChange={(event) => {
                        const sessions = [...form.sessions];
                        sessions[index] = { ...session, start: event.target.value };
                        setForm({ ...form, sessions });
                      }}
                    />
                    <TextField
                      label="پایان"
                      type="time"
                      step={1800}
                      value={session.end}
                      onChange={(event) => {
                        const sessions = [...form.sessions];
                        sessions[index] = { ...session, end: event.target.value };
                        setForm({ ...form, sessions });
                      }}
                    />
                    <SelectField
                      label="الگوی هفته"
                      value={session.parity}
                      onChange={(event) => {
                        const sessions = [...form.sessions];
                        sessions[index] = { ...session, parity: event.target.value as Parity };
                        setForm({ ...form, sessions });
                      }}
                    >
                      {(Object.keys(PARITY_LABELS) as Parity[]).map((parity) => (
                        <option key={parity} value={parity}>
                          {PARITY_LABELS[parity]}
                        </option>
                      ))}
                    </SelectField>
                    <TextField
                      label="مکان این جلسه"
                      value={session.location}
                      onChange={(event) => {
                        const sessions = [...form.sessions];
                        sessions[index] = { ...session, location: event.target.value };
                        setForm({ ...form, sessions });
                      }}
                      placeholder="اختیاری"
                    />
                    <IconButton
                      label="حذف جلسه"
                      variant="ghost"
                      icon={<X size={16} />}
                      onClick={() =>
                        setForm({ ...form, sessions: form.sessions.filter((_, itemIndex) => itemIndex !== index) })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <Checkbox
              checked={form.active}
              onChange={(checked) => setForm({ ...form, active: checked })}
              label="این ارائه فعال است"
              description="ارائه‌های غیرفعال در انتخاب واحد نمایش داده نمی‌شوند."
            />
          </div>
        )}
      </Modal>

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        size="lg"
        title="ورود گروهی ارائه‌ها (Excel / CSV)"
        subtitle="داده‌ها را از Excel کپی کنید یا فایل CSV را در این کادر بچسبانید"
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(false)}>
              انصراف
            </Button>
            <Button variant="secondary" onClick={runImportCheck} leadingIcon={<Upload size={15} />}>
              بررسی داده‌ها
            </Button>
            <Button
              variant="primary"
              onClick={commitImport}
              disabled={!importResult?.validCount}
              leadingIcon={<Save size={15} />}
            >
              {importResult?.validCount ? `ورود ${toFa(importResult.validCount)} ارائه` : 'ورود داده‌ها'}
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="row-between" style={{ flexWrap: 'wrap' }}>
            <p className="t-xs muted" style={{ lineHeight: 1.9, maxWidth: '60ch' }}>
              ستون‌ها به ترتیب: کد درس، کد ارائه، گروه، استاد، ترم، ظرفیت، ثبت‌نام، روز، ساعت شروع،
              ساعت پایان، مکان. هر ردیف می‌تواند یک جلسه باشد؛ ردیف‌های هم‌کد ارائه تجمیع می‌شوند.
            </p>
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={<Download size={14} />}
              onClick={() => download('offering-template.csv', offeringImportTemplate(), 'text/csv;charset=utf-8')}
            >
              دانلود قالب
            </Button>
          </div>

          <TextAreaField
            label="داده‌های ورودی"
            value={importText}
            onChange={(event) => {
              setImportText(event.target.value);
              setImportResult(null);
            }}
            placeholder={'1041,10414,4,دکتر حسینی,1403-2,30,0,یکشنبه,16:00,18:00,کلاس ۲۱۰'}
            rows={8}
          />

          <label className="row gap-2" style={{ cursor: 'pointer' }}>
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) {
                  const text = await file.text();
                  setImportText(text);
                  setImportResult(null);
                }
                event.target.value = '';
              }}
            />
            <span className="btn btn--secondary btn--sm">
              <Upload size={14} /> انتخاب فایل CSV
            </span>
          </label>

          {importResult && (
            <div className="stack-sm">
              <div className={`notice notice--${importResult.errors.length ? 'warning' : 'success'}`}>
                <CalendarDays size={16} className="notice__icon" />
                <span>
                  {toFa(importResult.validCount)} ارائه معتبر آماده ورود است
                  {importResult.errors.length
                    ? ` و ${toFa(importResult.errors.length)} ردیف خطا دارد.`
                    : ' و خطایی وجود ندارد.'}
                </span>
              </div>
              {importResult.errors.length > 0 && (
                <div className="stack-sm" style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {importResult.errors.map((error) => (
                    <div key={`${error.line}-${error.message}`} className="checklist__item is-bad">
                      <TriangleAlert size={13} /> ردیف {toFa(error.line)}: {error.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
