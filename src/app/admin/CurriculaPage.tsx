import { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Pencil, Plus, Save, Send, Trash2, X } from 'lucide-react';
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
  SegmentedControl,
  SelectField,
  TextField,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { uid, nowIso } from '@/lib/id';
import { COURSE_KIND_LABELS, type Curriculum } from '@/lib/types';
import { courseUnits } from '@/lib/courses';
import { toFa } from '@/lib/toFa';

export function CurriculaPage() {
  const { db, upsertCurriculum, deleteCurriculum, notify, confirm } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<Curriculum | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newCourseId, setNewCourseId] = useState('');

  const rows = useMemo(
    () =>
      db.curricula.filter((curriculum) => {
        if (filter === 'published' && !curriculum.published) return false;
        if (filter === 'draft' && curriculum.published) return false;
        if (!search.trim()) return true;
        const major = db.majors.find((item) => item.id === curriculum.majorId);
        return (
          curriculum.title.includes(search.trim()) ||
          (major?.name ?? '').includes(search.trim()) ||
          curriculum.orientation.includes(search.trim())
        );
      }),
    [db.curricula, db.majors, filter, search],
  );

  const unitsOf = (curriculum: Curriculum) =>
    curriculum.rows.reduce((sum, row) => {
      const course = db.courses.find((item) => item.id === row.courseId);
      return sum + (course ? courseUnits(course) : 0);
    }, 0);

  const startCreate = () => {
    const major = db.majors[0];
    setEditing({
      id: uid('cur'),
      majorId: major?.id ?? '',
      orientation: major?.orientations[0] ?? '',
      entryYear: major?.entryYears[0] ?? 1402,
      title: major ? `چارت رسمی ${major.name} — ورودی ${toFa(1402)}` : 'چارت رسمی',
      official: true,
      published: false,
      rows: [],
      updatedAt: nowIso(),
    });
    setErrors({});
  };

  const availableCourses = useMemo(() => {
    if (!editing) return [];
    return db.courses.filter(
      (course) =>
        (course.majorId === editing.majorId || course.majorId === '*') &&
        !editing.rows.some((row) => row.courseId === course.id),
    );
  }, [db.courses, editing]);

  const save = () => {
    if (!editing) return;
    const next: Record<string, string> = {};
    if (editing.title.trim().length < 5) next.title = 'عنوان چارت را کامل وارد کنید.';
    if (!editing.rows.length) next.rows = 'حداقل یک درس به چارت اضافه کنید.';
    setErrors(next);
    if (Object.keys(next).length) return;
    upsertCurriculum({ ...editing, updatedAt: nowIso() });
    notify('چارت درسی ذخیره شد.', 'success');
    setEditing(null);
  };

  const handleDelete = async (curriculum: Curriculum) => {
    const ok = await confirm({
      title: 'حذف چارت',
      message: `چارت «${curriculum.title}» حذف می‌شود. این عمل قابل بازگشت نیست.`,
      confirmLabel: 'حذف چارت',
    });
    if (ok) {
      deleteCurriculum(curriculum.id);
      notify('چارت حذف شد.', 'info');
    }
  };

  const columns: Column<Curriculum>[] = [
    {
      key: 'title',
      header: 'عنوان چارت',
      render: (curriculum) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{curriculum.title}</span>
          <span className="course-name-cell__meta">
            {db.majors.find((major) => major.id === curriculum.majorId)?.name ?? '—'} • {curriculum.orientation} •{' '}
            ورودی {toFa(curriculum.entryYear)}
          </span>
        </div>
      ),
    },
    {
      key: 'rows',
      header: 'دروس',
      width: '80px',
      render: (curriculum) => <span className="num">{toFa(curriculum.rows.length)}</span>,
    },
    {
      key: 'units',
      header: 'واحد',
      width: '80px',
      render: (curriculum) => <span className="num">{toFa(unitsOf(curriculum))}</span>,
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: '130px',
      render: (curriculum) =>
        curriculum.published ? (
          <Badge tone="success" icon={<CheckCircle2 size={11} />}>
            منتشر شده
          </Badge>
        ) : (
          <Badge tone="warning">پیش‌نویس</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'عملیات',
      align: 'end',
      width: '150px',
      render: (curriculum) => (
        <div className="cell-actions">
          <IconButton
            label={curriculum.published ? 'لغو انتشار' : 'انتشار'}
            size="sm"
            variant="ghost"
            icon={<Send size={15} />}
            onClick={() => {
              upsertCurriculum({ ...curriculum, published: !curriculum.published, updatedAt: nowIso() });
              notify(curriculum.published ? 'انتشار چارت لغو شد.' : 'چارت منتشر شد.', 'success');
            }}
          />
          <IconButton label="ویرایش" size="sm" variant="ghost" icon={<Pencil size={15} />} onClick={() => setEditing({ ...curriculum, rows: [...curriculum.rows] })} />
          <IconButton label="حذف" size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => void handleDelete(curriculum)} />
        </div>
      ),
    },
  ];

  const editingMajor = db.majors.find((major) => major.id === editing?.majorId);

  return (
    <div className="stack-lg">
      <PageHeader
        title="مدیریت چارت‌ها"
        icon={<Layers size={26} />}
        subtitle="ایجاد و ویرایش چارت رسمی رشته‌ها و انتشار برای دانشجویان"
        actions={
          <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={startCreate}>
            چارت جدید
          </Button>
        }
      />

      <SectionCard
        title="چارت‌های درسی"
        icon={<Layers size={18} />}
        subtitle={`${toFa(db.curricula.length)} چارت`}
        action={
          <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
            <SearchField value={search} onChange={setSearch} placeholder="جستجوی چارت…" />
            <SegmentedControl
              items={[
                { id: 'all', label: 'همه' },
                { id: 'published', label: 'منتشر شده' },
                { id: 'draft', label: 'پیش‌نویس' },
              ]}
              value={filter}
              onChange={(value) => setFilter(value as 'all' | 'published' | 'draft')}
            />
          </div>
        }
      >
        <DataTable columns={columns} rows={rows} rowKey={(curriculum) => curriculum.id} emptyTitle="چارتی یافت نشد" />
      </SectionCard>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        size="lg"
        title={editing && db.curricula.some((item) => item.id === editing.id) ? 'ویرایش چارت درسی' : 'ایجاد چارت درسی جدید'}
        subtitle={editing ? `${toFa(editing.rows.length)} درس • ${toFa(unitsOf(editing))} واحد` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              انصراف
            </Button>
            <Button variant="primary" leadingIcon={<Save size={16} />} onClick={save}>
              ذخیره چارت
            </Button>
          </>
        }
      >
        {editing && (
          <div className="stack">
            <div className="form-grid">
              <SelectField
                label="رشته"
                value={editing.majorId}
                onChange={(event) => {
                  const major = db.majors.find((item) => item.id === event.target.value);
                  setEditing({
                    ...editing,
                    majorId: event.target.value,
                    orientation: major?.orientations[0] ?? '',
                    entryYear: major?.entryYears[0] ?? editing.entryYear,
                  });
                }}
              >
                {db.majors.map((major) => (
                  <option key={major.id} value={major.id}>
                    {major.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="گرایش"
                value={editing.orientation}
                onChange={(event) => setEditing({ ...editing, orientation: event.target.value })}
              >
                {(editingMajor?.orientations ?? []).map((orientation) => (
                  <option key={orientation} value={orientation}>
                    {orientation}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="سال ورود"
                value={String(editing.entryYear)}
                onChange={(event) => setEditing({ ...editing, entryYear: Number(event.target.value) })}
              >
                {(editingMajor?.entryYears ?? [1402]).map((year) => (
                  <option key={year} value={year}>
                    {toFa(year)}
                  </option>
                ))}
              </SelectField>
              <TextField
                label="عنوان چارت"
                value={editing.title}
                onChange={(event) => setEditing({ ...editing, title: event.target.value })}
                error={errors.title}
                required
              />
            </div>

            <Checkbox
              checked={editing.published}
              onChange={(checked) => setEditing({ ...editing, published: checked })}
              label="انتشار چارت برای دانشجویان"
              description="چارت منتشرشده در صفحه چارت درسی دانشجو نمایش داده می‌شود."
            />

            <div className="stack-sm">
              <div className="row-between">
                <span className="field__label">دروس چارت</span>
                <Badge tone="neutral">{toFa(unitsOf(editing))} واحد</Badge>
              </div>
              {errors.rows && <span className="field__error">{errors.rows}</span>}

              <div className="stack-sm" style={{ maxHeight: 320, overflowY: 'auto' }}>
                {editing.rows.map((row, index) => {
                  const course = db.courses.find((item) => item.id === row.courseId);
                  return (
                    <div key={`${row.courseId}-${index}`} className="row gap-2" style={{ flexWrap: 'nowrap' }}>
                      <span className="grow t-sm">
                        {course ? `${course.name} (${toFa(course.code)})` : 'درس حذف‌شده'}
                        <span className="t-xs faint"> — {course ? COURSE_KIND_LABELS[course.kind] : ''}</span>
                      </span>
                      <input
                        type="number"
                        className="input"
                        style={{ width: 74, minHeight: 36, padding: '4px 8px' }}
                        value={row.suggestedTerm}
                        min={1}
                        max={12}
                        onChange={(event) => {
                          const value = Number(event.target.value) || 1;
                          setEditing({
                            ...editing,
                            rows: editing.rows.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, suggestedTerm: value } : item,
                            ),
                          });
                        }}
                        aria-label="ترم پیشنهادی"
                      />
                      <IconButton
                        label="حذف درس"
                        size="sm"
                        variant="ghost"
                        icon={<X size={15} />}
                        onClick={() =>
                          setEditing({ ...editing, rows: editing.rows.filter((_, itemIndex) => itemIndex !== index) })
                        }
                      />
                    </div>
                  );
                })}
                {!editing.rows.length && <p className="t-xs muted">هنوز درسی اضافه نشده است.</p>}
              </div>

              <div className="row gap-2">
                <SelectField
                  label="افزودن درس"
                  value={newCourseId}
                  onChange={(event) => setNewCourseId(event.target.value)}
                  wrapClassName="grow"
                >
                  <option value="">انتخاب درس…</option>
                  {availableCourses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name} ({course.code})
                    </option>
                  ))}
                </SelectField>
                <Button
                  variant="soft"
                  leadingIcon={<Plus size={15} />}
                  style={{ alignSelf: 'flex-end' }}
                  onClick={() => {
                    if (!newCourseId) return;
                    setEditing({
                      ...editing,
                      rows: [...editing.rows, { courseId: newCourseId, suggestedTerm: 1 }],
                    });
                    setNewCourseId('');
                  }}
                >
                  افزودن
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
