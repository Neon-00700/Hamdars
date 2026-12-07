import { useMemo, useState } from 'react';
import { GraduationCap, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Button,
  Chip,
  DataTable,
  IconButton,
  Modal,
  PageHeader,
  SearchField,
  SectionCard,
  TextAreaField,
  TextField,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { uid } from '@/lib/id';
import type { Major } from '@/lib/types';
import { toFa } from '@/lib/toFa';

const YEARS = [1398, 1399, 1400, 1401, 1402, 1403, 1404, 1405];

export function MajorsPage() {
  const { db, upsertMajor, deleteMajor, notify, confirm } = useApp();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Major | null>(null);
  const [form, setForm] = useState({
    name: '',
    faculty: '',
    orientationText: '',
    entryYears: [1402] as number[],
    description: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const rows = useMemo(
    () =>
      db.majors.filter(
        (major) =>
          !search.trim() ||
          major.name.includes(search.trim()) ||
          major.faculty.includes(search.trim()),
      ),
    [db.majors, search],
  );

  const openCreate = () => {
    setEditing({
      id: uid('major'),
      name: '',
      faculty: '',
      orientations: [],
      entryYears: [1402],
    });
    setForm({ name: '', faculty: '', orientationText: '', entryYears: [1402], description: '' });
    setErrors({});
  };

  const openEdit = (major: Major) => {
    setEditing(major);
    setForm({
      name: major.name,
      faculty: major.faculty,
      orientationText: major.orientations.join('، '),
      entryYears: major.entryYears,
      description: major.description ?? '',
    });
    setErrors({});
  };

  const save = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 3) next.name = 'نام رشته را کامل وارد کنید.';
    if (!form.faculty.trim()) next.faculty = 'دانشکده را وارد کنید.';
    setErrors(next);
    if (Object.keys(next).length || !editing) return;

    const orientations = form.orientationText
      .split(/[،,]/)
      .map((item) => item.trim())
      .filter(Boolean);

    upsertMajor({
      ...editing,
      name: form.name.trim(),
      faculty: form.faculty.trim(),
      orientations: orientations.length ? orientations : ['بدون گرایش'],
      entryYears: form.entryYears.length ? [...form.entryYears].sort() : [1402],
      description: form.description.trim() || undefined,
    });
    notify('رشته ذخیره شد.', 'success');
    setEditing(null);
  };

  const handleDelete = async (major: Major) => {
    const ok = await confirm({
      title: 'حذف رشته',
      message: `با حذف «${major.name}»، تمام دروس، ارائه‌ها و چارت‌های این رشته نیز حذف می‌شوند. این عمل قابل بازگشت نیست.`,
      confirmLabel: 'حذف رشته',
    });
    if (ok) {
      deleteMajor(major.id);
      notify('رشته و اطلاعات مرتبط حذف شد.', 'info');
    }
  };

  const columns: Column<Major>[] = [
    {
      key: 'name',
      header: 'نام رشته',
      render: (major) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{major.name}</span>
          <span className="course-name-cell__meta">{major.faculty}</span>
        </div>
      ),
    },
    {
      key: 'orientations',
      header: 'گرایش‌ها',
      render: (major) => (
        <div className="row-wrap gap-1">
          {major.orientations.map((orientation) => (
            <Badge key={orientation} tone="neutral">
              {orientation}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'years',
      header: 'سال‌های ورود',
      render: (major) => <span className="t-xs num">{major.entryYears.map((year) => toFa(year)).join('، ')}</span>,
    },
    {
      key: 'courses',
      header: 'دروس',
      width: '80px',
      render: (major) => (
        <span className="num">{toFa(db.courses.filter((course) => course.majorId === major.id).length)}</span>
      ),
    },
    {
      key: 'curricula',
      header: 'چارت‌ها',
      width: '80px',
      render: (major) => (
        <span className="num">{toFa(db.curricula.filter((curriculum) => curriculum.majorId === major.id).length)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'عملیات',
      align: 'end',
      width: '110px',
      render: (major) => (
        <div className="cell-actions">
          <IconButton label="ویرایش" size="sm" variant="ghost" icon={<Pencil size={15} />} onClick={() => openEdit(major)} />
          <IconButton
            label="حذف"
            size="sm"
            variant="ghost"
            icon={<Trash2 size={15} />}
            onClick={() => void handleDelete(major)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="مدیریت رشته‌ها"
        icon={<GraduationCap size={26} />}
        subtitle="تعریف رشته، گرایش و سال ورود؛ اتصال چارت به رشته"
        actions={
          <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={openCreate}>
            رشته جدید
          </Button>
        }
      />

      <SectionCard
        title="رشته‌های تحصیلی"
        icon={<GraduationCap size={18} />}
        subtitle={`${toFa(db.majors.length)} رشته`}
        action={<SearchField value={search} onChange={setSearch} placeholder="جستجوی رشته…" />}
      >
        <DataTable columns={columns} rows={rows} rowKey={(major) => major.id} emptyTitle="رشته‌ای یافت نشد" />
      </SectionCard>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing && db.majors.some((major) => major.id === editing.id) ? 'ویرایش رشته' : 'تعریف رشته جدید'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              انصراف
            </Button>
            <Button variant="primary" leadingIcon={<Save size={16} />} onClick={save}>
              ذخیره رشته
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="form-grid">
            <TextField
              label="نام رشته"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              error={errors.name}
              placeholder="مثال: مهندسی کامپیوتر"
              required
            />
            <TextField
              label="دانشکده"
              value={form.faculty}
              onChange={(event) => setForm((prev) => ({ ...prev, faculty: event.target.value }))}
              error={errors.faculty}
              placeholder="مثال: دانشکده مهندسی"
              required
            />
          </div>
          <TextField
            label="گرایش‌ها"
            value={form.orientationText}
            onChange={(event) => setForm((prev) => ({ ...prev, orientationText: event.target.value }))}
            hint="گرایش‌ها را با ویرگول جدا کنید؛ مثال: نرم‌افزار، هوش مصنوعی"
          />
          <div className="field">
            <span className="field__label">سال‌های ورود</span>
            <div className="row-wrap gap-1">
              {YEARS.map((year) => (
                <Chip
                  key={year}
                  active={form.entryYears.includes(year)}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      entryYears: prev.entryYears.includes(year)
                        ? prev.entryYears.filter((value) => value !== year)
                        : [...prev.entryYears, year],
                    }))
                  }
                >
                  {toFa(year)}
                </Chip>
              ))}
            </div>
          </div>
          <TextAreaField
            label="توضیحات"
            value={form.description}
            onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            placeholder="توضیح کوتاه درباره رشته و گرایش‌ها…"
          />
        </div>
      </Modal>
    </div>
  );
}
