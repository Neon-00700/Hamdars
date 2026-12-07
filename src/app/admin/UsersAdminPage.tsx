import { useMemo, useState } from 'react';
import { Pencil, Plus, Save, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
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
  TextField,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { uid, nowIso } from '@/lib/id';
import { ROLE_LABELS, type Role, type User } from '@/lib/types';
import { formatJalaliLong } from '@/lib/jalali';
import { toFa } from '@/lib/toFa';

const ROLES: Role[] = ['admin', 'edu_manager', 'operator', 'supporter', 'student'];

interface UserForm {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  studentNo: string;
  majorId: string;
  entryYear: string;
  phone: string;
  active: boolean;
}

export function UsersAdminPage() {
  const { db, user, upsertUser, deleteUser, setUserRole, toggleUserActive, notify, confirm } = useApp();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [form, setForm] = useState<UserForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const rows = useMemo(
    () =>
      db.users.filter((item) => {
        if (roleFilter !== 'all' && item.role !== roleFilter) return false;
        if (!search.trim()) return true;
        return (
          item.name.includes(search.trim()) ||
          item.email.includes(search.trim()) ||
          (item.studentNo ?? '').includes(search.trim())
        );
      }),
    [db.users, roleFilter, search],
  );

  const openCreate = () => {
    setForm({
      id: uid('user'),
      name: '',
      email: '',
      password: '12345678',
      role: 'student',
      studentNo: '',
      majorId: db.majors[0]?.id ?? '',
      entryYear: '1402',
      phone: '',
      active: true,
    });
    setErrors({});
  };

  const openEdit = (target: User) => {
    setForm({
      id: target.id,
      name: target.name,
      email: target.email,
      password: target.password,
      role: target.role,
      studentNo: target.studentNo ?? '',
      majorId: target.majorId ?? '',
      entryYear: String(target.entryYear ?? ''),
      phone: target.phone ?? '',
      active: target.active,
    });
    setErrors({});
  };

  const save = () => {
    if (!form) return;
    const next: Record<string, string> = {};
    if (form.name.trim().length < 3) next.name = 'نام را کامل وارد کنید.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'ایمیل معتبر نیست.';
    if (db.users.some((item) => item.email.toLowerCase() === form.email.trim().toLowerCase() && item.id !== form.id)) {
      next.email = 'این ایمیل قبلاً ثبت شده است.';
    }
    if (form.password.length < 8) next.password = 'رمز عبور باید حداقل ۸ کاراکتر باشد.';
    if (form.role === 'student' && !/^\d{8,12}$/.test(form.studentNo.trim())) {
      next.studentNo = 'شماره دانشجویی ۸ تا ۱۲ رقم است.';
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    const target: User = {
      id: form.id,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: form.role,
      active: form.active,
      studentNo: form.role === 'student' ? form.studentNo.trim() : form.studentNo.trim() || undefined,
      majorId: form.role === 'student' ? form.majorId || undefined : form.majorId || undefined,
      entryYear: form.entryYear ? Number(form.entryYear) : undefined,
      phone: form.phone.trim() || undefined,
      createdAt: db.users.find((item) => item.id === form.id)?.createdAt ?? nowIso(),
    };
    upsertUser(target);
    notify('کاربر ذخیره شد.', 'success');
    setForm(null);
  };

  const handleDelete = async (target: User) => {
    const ok = await confirm({
      title: 'حذف کاربر',
      message: `کاربر «${target.name}» و برنامه‌ها و تیکت‌های او حذف می‌شود. این عمل قابل بازگشت نیست.`,
      confirmLabel: 'حذف کاربر',
    });
    if (ok) {
      deleteUser(target.id);
      notify('کاربر حذف شد.', 'info');
    }
  };

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'کاربر',
      render: (target) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{target.name}</span>
          <span className="course-name-cell__meta">{target.email}</span>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'نقش',
      width: '160px',
      render: (target) => (
        <select
          className="select select--plain"
          value={target.role}
          onChange={(event) => {
            setUserRole(target.id, event.target.value as Role);
            notify(`نقش ${target.name} به ${ROLE_LABELS[event.target.value as Role]} تغییر کرد.`, 'success');
          }}
          aria-label={`نقش ${target.name}`}
          style={{ minHeight: 34, padding: '4px 8px', fontSize: 'var(--text-xs)' }}
          disabled={target.id === user?.id}
        >
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'studentNo',
      header: 'شماره دانشجویی',
      width: '130px',
      render: (target) => <span className="num t-xs">{target.studentNo ? toFa(target.studentNo) : '—'}</span>,
    },
    {
      key: 'major',
      header: 'رشته',
      render: (target) => (
        <span className="t-xs">
          {db.majors.find((major) => major.id === target.majorId)?.name ?? '—'}
          {target.entryYear ? ` • ${toFa(target.entryYear)}` : ''}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'تاریخ عضویت',
      width: '120px',
      render: (target) => <span className="t-xs muted">{formatJalaliLong(target.createdAt)}</span>,
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: '100px',
      render: (target) =>
        target.active ? <Badge tone="success">فعال</Badge> : <Badge tone="neutral">غیرفعال</Badge>,
    },
    {
      key: 'actions',
      header: 'عملیات',
      align: 'end',
      width: '150px',
      render: (target) => (
        <div className="cell-actions">
          <IconButton
            label={target.active ? 'غیرفعال‌کردن' : 'فعال‌کردن'}
            size="sm"
            variant="ghost"
            icon={<ShieldCheck size={15} />}
            onClick={() => {
              toggleUserActive(target.id);
              notify(target.active ? 'حساب کاربر غیرفعال شد.' : 'حساب کاربر فعال شد.', 'info');
            }}
            disabled={target.id === user?.id}
          />
          <IconButton label="ویرایش" size="sm" variant="ghost" icon={<Pencil size={15} />} onClick={() => openEdit(target)} />
          <IconButton
            label="حذف"
            size="sm"
            variant="ghost"
            icon={<Trash2 size={15} />}
            onClick={() => void handleDelete(target)}
            disabled={target.id === user?.id}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="کاربران و نقش‌ها"
        icon={<Users size={26} />}
        subtitle="مدیریت کاربران، نقش‌ها و سطح دسترسی"
        actions={
          <Button variant="primary" leadingIcon={<UserPlus size={16} />} onClick={openCreate}>
            کاربر جدید
          </Button>
        }
      />

      <div className="stat-grid stat-grid--5">
        {ROLES.map((role) => (
          <div key={role} className="stat">
            <div className="stat__text">
              <span className="stat__label">{ROLE_LABELS[role]}</span>
              <span className="stat__value num">{toFa(db.users.filter((item) => item.role === role).length)}</span>
            </div>
            <span className="stat__icon">
              <Users size={20} />
            </span>
          </div>
        ))}
      </div>

      <SectionCard
        title="فهرست کاربران"
        icon={<Users size={18} />}
        subtitle={`${toFa(rows.length)} کاربر`}
        action={
          <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
            <SearchField value={search} onChange={setSearch} placeholder="جستجوی نام، ایمیل یا شماره دانشجویی…" />
            <SelectField label="نقش" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="all">همه نقش‌ها</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </SelectField>
          </div>
        }
      >
        <DataTable columns={columns} rows={rows} rowKey={(target) => target.id} emptyTitle="کاربری یافت نشد" />
      </SectionCard>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        size="lg"
        title={form && db.users.some((item) => item.id === form.id) ? 'ویرایش کاربر' : 'ثبت کاربر جدید'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)}>
              انصراف
            </Button>
            <Button variant="primary" leadingIcon={<Save size={16} />} onClick={save}>
              ذخیره کاربر
            </Button>
          </>
        }
      >
        {form && (
          <div className="stack">
            <div className="form-grid">
              <TextField
                label="نام و نام خانوادگی"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                error={errors.name}
                required
              />
              <TextField
                label="ایمیل"
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                error={errors.email}
                required
              />
              <TextField
                label="رمز عبور"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                error={errors.password}
                hint="حداقل ۸ کاراکتر — در نسخه محلی به‌صورت ساده ذخیره می‌شود"
                required
              />
              <SelectField
                label="نقش"
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </SelectField>
              {form.role === 'student' && (
                <>
                  <TextField
                    label="شماره دانشجویی"
                    value={form.studentNo}
                    onChange={(event) => setForm({ ...form, studentNo: event.target.value })}
                    error={errors.studentNo}
                    inputMode="numeric"
                  />
                  <SelectField
                    label="رشته"
                    value={form.majorId}
                    onChange={(event) => setForm({ ...form, majorId: event.target.value })}
                  >
                    <option value="">بدون رشته</option>
                    {db.majors.map((major) => (
                      <option key={major.id} value={major.id}>
                        {major.name}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    label="سال ورود"
                    value={form.entryYear}
                    onChange={(event) => setForm({ ...form, entryYear: event.target.value })}
                  >
                    <option value="">—</option>
                    {[1398, 1399, 1400, 1401, 1402, 1403, 1404].map((year) => (
                      <option key={year} value={year}>
                        {toFa(year)}
                      </option>
                    ))}
                  </SelectField>
                </>
              )}
              <TextField
                label="شماره تماس"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </div>
            <Checkbox
              checked={form.active}
              onChange={(checked) => setForm({ ...form, active: checked })}
              label="حساب کاربری فعال است"
              description="کاربران غیرفعال نمی‌توانند وارد سامانه شوند."
            />
            <div className="notice notice--info">
              <Plus size={16} className="notice__icon" />
              <span>
                سطح دسترسی هر نقش: مدیر کل (کامل)، مدیر آموزشی (رشته، چارت، درس، ارائه، کاربران)،
                اپراتور (دروس و ارائه‌ها و تیکت‌ها)، پشتیبان (تیکت‌ها) و دانشجو (انتخاب واحد و برنامه‌ریزی).
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
