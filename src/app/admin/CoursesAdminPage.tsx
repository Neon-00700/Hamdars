import { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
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
import {
  COURSE_KINDS,
  COURSE_KIND_LABELS,
  type Course,
  type CourseKind,
} from '@/lib/types';
import { courseUnits } from '@/lib/courses';
import { toFa } from '@/lib/toFa';

interface FormState {
  majorId: string;
  code: string;
  name: string;
  kind: CourseKind;
  theoryUnits: number;
  practicalUnits: number;
  colorIndex: number;
  prerequisites: string[];
  corequisites: string[];
  active: boolean;
  description: string;
}

export function CoursesAdminPage() {
  const { db, upsertCourse, deleteCourse, notify, confirm } = useApp();
  const [search, setSearch] = useState('');
  const [majorFilter, setMajorFilter] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [prereqToAdd, setPrereqToAdd] = useState('');
  const [coreqToAdd, setCoreqToAdd] = useState('');

  const filtered = useMemo(
    () =>
      db.courses.filter((course) => {
        if (majorFilter !== 'all' && course.majorId !== majorFilter) return false;
        if (!search.trim()) return true;
        return course.name.includes(search.trim()) || course.code.includes(search.trim());
      }),
    [db.courses, majorFilter, search],
  );

  const majorName = (id: string) =>
    id === '*' ? 'عمومی (همه رشته‌ها)' : db.majors.find((major) => major.id === id)?.name ?? '—';

  const openCreate = () => {
    setEditingId(uid('course'));
    setForm({
      majorId: db.majors[0]?.id ?? '',
      code: '',
      name: '',
      kind: 'core',
      theoryUnits: 3,
      practicalUnits: 0,
      colorIndex: 1,
      prerequisites: [],
      corequisites: [],
      active: true,
      description: '',
    });
    setErrors({});
  };

  const openEdit = (course: Course) => {
    setEditingId(course.id);
    setForm({
      majorId: course.majorId,
      code: course.code,
      name: course.name,
      kind: course.kind,
      theoryUnits: course.theoryUnits,
      practicalUnits: course.practicalUnits,
      colorIndex: course.colorIndex,
      prerequisites: [...course.prerequisites],
      corequisites: [...course.corequisites],
      active: course.active,
      description: course.description ?? '',
    });
    setErrors({});
  };

  const save = () => {
    if (!form || !editingId) return;
    const next: Record<string, string> = {};
    if (!/^\d{3,6}$/.test(form.code.trim())) next.code = 'کد درس باید ۳ تا ۶ رقم باشد.';
    if (db.courses.some((course) => course.code === form.code.trim() && course.id !== editingId)) {
      next.code = 'این کد درس قبلاً ثبت شده است.';
    }
    if (form.name.trim().length < 3) next.name = 'نام درس را کامل وارد کنید.';
    if (form.theoryUnits + form.practicalUnits < 1) next.units = 'حداقل یک واحد لازم است.';
    setErrors(next);
    if (Object.keys(next).length) return;

    upsertCourse({
      id: editingId,
      majorId: form.majorId,
      code: form.code.trim(),
      name: form.name.trim(),
      theoryUnits: Number(form.theoryUnits),
      practicalUnits: Number(form.practicalUnits),
      kind: form.kind,
      colorIndex: form.colorIndex,
      prerequisites: form.prerequisites,
      corequisites: form.corequisites,
      active: form.active,
      description: form.description.trim() || undefined,
    });
    notify('درس ذخیره شد.', 'success');
    setForm(null);
    setEditingId(null);
  };

  const handleDelete = async (course: Course) => {
    const ok = await confirm({
      title: 'حذف درس',
      message: `درس «${course.name}» و همه کدهای ارائه آن حذف می‌شود و از چارت‌ها و برنامه‌ها برداشته می‌شود.`,
      confirmLabel: 'حذف درس',
    });
    if (ok) {
      deleteCourse(course.id);
      notify('درس حذف شد.', 'info');
    }
  };

  const columns: Column<Course>[] = [
    {
      key: 'code',
      header: 'کد درس',
      width: '86px',
      render: (course) => <span className="num fw-bold">{toFa(course.code)}</span>,
    },
    {
      key: 'name',
      header: 'نام درس',
      render: (course) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{course.name}</span>
          <span className="course-name-cell__meta">{majorName(course.majorId)}</span>
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'نوع',
      width: '86px',
      render: (course) => <Badge tone="neutral">{COURSE_KIND_LABELS[course.kind]}</Badge>,
    },
    {
      key: 'units',
      header: 'واحد',
      width: '80px',
      render: (course) => (
        <span className="num t-xs">
          {toFa(course.theoryUnits)}
          {course.practicalUnits ? ` + ${toFa(course.practicalUnits)}` : ''}
        </span>
      ),
    },
    {
      key: 'prereq',
      header: 'پیش‌نیاز',
      render: (course) => (
        <span className="t-xs muted">
          {course.prerequisites.length
            ? course.prerequisites
                .map((id) => db.courses.find((item) => item.id === id)?.name ?? '—')
                .join('، ')
            : '—'}
        </span>
      ),
    },
    {
      key: 'offerings',
      header: 'ارائه',
      width: '80px',
      render: (course) => (
        <span className="num">{toFa(db.offerings.filter((offering) => offering.courseId === course.id).length)}</span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: '90px',
      render: (course) =>
        course.active ? <Badge tone="success">فعال</Badge> : <Badge tone="neutral">غیرفعال</Badge>,
    },
    {
      key: 'actions',
      header: 'عملیات',
      align: 'end',
      width: '110px',
      render: (course) => (
        <div className="cell-actions">
          <IconButton label="ویرایش" size="sm" variant="ghost" icon={<Pencil size={15} />} onClick={() => openEdit(course)} />
          <IconButton label="حذف" size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => void handleDelete(course)} />
        </div>
      ),
    },
  ];

  const scopeCourses = db.courses.filter(
    (course) => form && (course.majorId === form.majorId || course.majorId === '*') && course.id !== editingId,
  );

  return (
    <div className="stack-lg">
      <PageHeader
        title="مدیریت دروس"
        icon={<BookOpen size={26} />}
        subtitle="کد درس، واحد نظری و عملی، نوع درس، پیش‌نیاز و هم‌نیاز"
        actions={
          <>
            <Badge tone="primary" size="lg">
              {toFa(db.courses.length)} درس • {toFa(db.courses.reduce((sum, course) => sum + courseUnits(course), 0))} واحد
            </Badge>
            <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={openCreate}>
              درس جدید
            </Button>
          </>
        }
      />

      <SectionCard
        title="بانک دروس"
        icon={<BookOpen size={18} />}
        subtitle={`${toFa(filtered.length)} درس`}
        action={
          <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
            <SearchField value={search} onChange={setSearch} placeholder="جستجوی نام یا کد درس…" />
            <SelectField label="رشته" value={majorFilter} onChange={(event) => setMajorFilter(event.target.value)}>
              <option value="all">همه رشته‌ها</option>
              <option value="*">دروس عمومی</option>
              {db.majors.map((major) => (
                <option key={major.id} value={major.id}>
                  {major.name}
                </option>
              ))}
            </SelectField>
          </div>
        }
      >
        <DataTable columns={columns} rows={filtered} rowKey={(course) => course.id} emptyTitle="درسی یافت نشد" />
      </SectionCard>

      <Modal
        open={Boolean(form)}
        onClose={() => {
          setForm(null);
          setEditingId(null);
        }}
        size="lg"
        title={editingId && db.courses.some((course) => course.id === editingId) ? 'ویرایش درس' : 'ثبت درس جدید'}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setForm(null);
                setEditingId(null);
              }}
            >
              انصراف
            </Button>
            <Button variant="primary" leadingIcon={<Save size={16} />} onClick={save}>
              ذخیره درس
            </Button>
          </>
        }
      >
        {form && (
          <div className="stack">
            <div className="form-grid">
              <SelectField
                label="رشته"
                value={form.majorId}
                onChange={(event) => setForm({ ...form, majorId: event.target.value })}
                required
              >
                <option value="*">عمومی (همه رشته‌ها)</option>
                {db.majors.map((major) => (
                  <option key={major.id} value={major.id}>
                    {major.name}
                  </option>
                ))}
              </SelectField>
              <TextField
                label="کد درس"
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value })}
                error={errors.code}
                inputMode="numeric"
                placeholder="مثال: 1041"
                required
              />
              <TextField
                label="نام درس"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                error={errors.name}
                required
              />
              <SelectField
                label="نوع درس"
                value={form.kind}
                onChange={(event) => setForm({ ...form, kind: event.target.value as CourseKind })}
              >
                {COURSE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {COURSE_KIND_LABELS[kind]}
                  </option>
                ))}
              </SelectField>
              <TextField
                label="واحد نظری"
                type="number"
                min={0}
                max={6}
                value={form.theoryUnits}
                onChange={(event) => setForm({ ...form, theoryUnits: Number(event.target.value) })}
              />
              <TextField
                label="واحد عملی"
                type="number"
                min={0}
                max={6}
                value={form.practicalUnits}
                onChange={(event) => setForm({ ...form, practicalUnits: Number(event.target.value) })}
                error={errors.units}
              />
            </div>

            <div className="field">
              <span className="field__label">رنگ درس</span>
              <div className="row-wrap gap-1">
                {Array.from({ length: 8 }).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setForm({ ...form, colorIndex: index + 1 })}
                    aria-label={`رنگ ${index + 1}`}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      background: `var(--course-${index + 1}-bar)`,
                      border: form.colorIndex === index + 1 ? '3px solid var(--color-text)' : '2px solid transparent',
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <span className="field__label">پیش‌نیازها</span>
                <div className="row gap-2">
                  <SelectField
                    value={prereqToAdd}
                    onChange={(event) => setPrereqToAdd(event.target.value)}
                    wrapClassName="grow"
                    aria-label="انتخاب پیش‌نیاز"
                  >
                    <option value="">انتخاب درس…</option>
                    {scopeCourses
                      .filter((course) => !form.prerequisites.includes(course.id))
                      .map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.name} ({course.code})
                        </option>
                      ))}
                  </SelectField>
                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() => {
                      if (!prereqToAdd) return;
                      setForm({ ...form, prerequisites: [...form.prerequisites, prereqToAdd] });
                      setPrereqToAdd('');
                    }}
                  >
                    افزودن
                  </Button>
                </div>
                <div className="row-wrap gap-1 mt-2">
                  {form.prerequisites.map((id) => {
                    const course = db.courses.find((item) => item.id === id);
                    return (
                      <span key={id} className="badge badge--primary">
                        {course?.name ?? id}
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, prerequisites: form.prerequisites.filter((item) => item !== id) })}
                          aria-label="حذف پیش‌نیاز"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="field">
                <span className="field__label">هم‌نیازها</span>
                <div className="row gap-2">
                  <SelectField
                    value={coreqToAdd}
                    onChange={(event) => setCoreqToAdd(event.target.value)}
                    wrapClassName="grow"
                    aria-label="انتخاب هم‌نیاز"
                  >
                    <option value="">انتخاب درس…</option>
                    {scopeCourses
                      .filter((course) => !form.corequisites.includes(course.id))
                      .map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.name} ({course.code})
                        </option>
                      ))}
                  </SelectField>
                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() => {
                      if (!coreqToAdd) return;
                      setForm({ ...form, corequisites: [...form.corequisites, coreqToAdd] });
                      setCoreqToAdd('');
                    }}
                  >
                    افزودن
                  </Button>
                </div>
                <div className="row-wrap gap-1 mt-2">
                  {form.corequisites.map((id) => {
                    const course = db.courses.find((item) => item.id === id);
                    return (
                      <span key={id} className="badge badge--primary">
                        {course?.name ?? id}
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, corequisites: form.corequisites.filter((item) => item !== id) })}
                          aria-label="حذف هم‌نیاز"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <TextAreaField
              label="توضیحات"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />

            <Checkbox
              checked={form.active}
              onChange={(checked) => setForm({ ...form, active: checked })}
              label="درس فعال است"
              description="دروس غیرفعال در فهرست انتخاب واحد نمایش داده نمی‌شوند."
            />

            <p className="t-xs muted">
              مجموع واحد این درس: {toFa(courseUnits({
                theoryUnits: form.theoryUnits,
                practicalUnits: form.practicalUnits,
              } as Course))} واحد
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
