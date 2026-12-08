import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { asset } from '@/lib/asset';
import { z } from 'zod';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Home,
  Layers,
  Lock,
  Mail,
  UserRound,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { Button, Checkbox, SelectField, TextField, ThemeToggle } from '@/components/ui';
import { toFa } from '@/lib/toFa';

const schema = z
  .object({
    name: z.string().trim().min(3, 'نام و نام خانوادگی را کامل وارد کنید'),
    username: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9._-]{3,24}$/, 'نام کاربری ۳ تا ۲۴ کاراکتر لاتین، عدد، نقطه یا خط تیره'),
    email: z
      .string()
      .trim()
      .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'ایمیل معتبر نیست'),
    studentNo: z
      .string()
      .trim()
      .refine((value) => value === '' || /^\d{8,12}$/.test(value), 'شماره دانشجویی باید ۸ تا ۱۲ رقم باشد'),
    majorId: z.string().min(1, 'رشته را انتخاب کنید'),
    entryYear: z.string().min(1, 'سال ورود را انتخاب کنید'),
    password: z.string().min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد'),
    confirm: z.string(),
    terms: z.literal(true, { errorMap: () => ({ message: 'پذیرش قوانین الزامی است' }) }),
  })
  .refine((data) => data.password === data.confirm, {
    path: ['confirm'],
    message: 'تکرار رمز عبور مطابقت ندارد',
  });

export function RegisterPage() {
  const { register, db, notify } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    studentNo: '',
    majorId: db.majors[0]?.id ?? '',
    entryYear: String(new Date().getFullYear() - 622),
    password: '',
    confirm: '',
  });
  const [terms, setTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  const update = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = schema.safeParse({ ...form, terms });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    const major = db.majors.find((item) => item.id === form.majorId);
    const result = register({
      name: form.name,
      username: form.username,
      email: form.email,
      password: form.password,
      studentNo: form.studentNo,
      majorId: form.majorId,
      entryYear: Number(form.entryYear),
    });
    if (!result.ok) {
      setFormError(result.error ?? 'ثبت‌نام ناموفق بود.');
      return;
    }
    if (major) {
      notify(`خوش آمدید! رشته ${major.name} برای شما ثبت شد.`, 'success');
    }
    navigate('/dashboard', { replace: true });
  };

  const years = Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - 622 - index);

  return (
    <div className="auth">
      <section className="auth__panel">
        <div className="row-between">
          <Link to="/" className="row gap-1 t-sm fw-bold" style={{ color: 'var(--color-primary)' }}>
            <Home size={16} /> بازگشت به صفحه اصلی
          </Link>
          <ThemeToggle compact />
        </div>

        <div className="stack-sm" style={{ alignItems: 'center', gap: 'var(--space-1)' }}>
          <div className="auth__brand">
            <span className="brand__mark">
              <GraduationCap size={24} />
            </span>
            <span className="auth__brand-name">هم‌درس</span>
          </div>
          <p className="auth__tagline">ساخت حساب دانشجویی جدید</p>
        </div>

        <div className="segmented" style={{ width: '100%', maxWidth: 420, margin: '0 auto' }} role="group">
          <Link to="/login" className="segmented__item" style={{ flex: 1 }}>
            <Lock size={15} /> ورود
          </Link>
          <button type="button" className="segmented__item is-active" style={{ flex: 1 }}>
            <UserRound size={15} /> ثبت‌نام
          </button>
        </div>

        <form className="auth__form" onSubmit={submit} noValidate style={{ maxWidth: 420 }}>
          {formError && (
            <div className="notice notice--danger">
              <span>{formError}</span>
            </div>
          )}
          <TextField
            label="نام و نام خانوادگی"
            placeholder="مثال: علی رضایی"
            value={form.name}
            onChange={(event) => update({ name: event.target.value })}
            error={errors.name}
            leadingIcon={<UserRound size={17} />}
            required
          />
          <TextField
            label="نام کاربری"
            placeholder="مثال: ali.rezaei"
            value={form.username}
            onChange={(event) => update({ username: event.target.value })}
            error={errors.username}
            leadingIcon={<UserRound size={17} />}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            hint="برای ورود کافی است؛ ایمیل لازم نیست."
            required
          />
          <TextField
            label="ایمیل (اختیاری)"
            placeholder="you@example.com"
            type="email"
            value={form.email}
            onChange={(event) => update({ email: event.target.value })}
            error={errors.email}
            leadingIcon={<Mail size={17} />}
            autoComplete="email"
          />
          <TextField
            label="شماره دانشجویی (اختیاری)"
            placeholder="۴۰۱۲۳۴۵۶۷"
            value={form.studentNo}
            onChange={(event) => update({ studentNo: event.target.value })}
            error={errors.studentNo}
            leadingIcon={<GraduationCap size={17} />}
            inputMode="numeric"
            hint="برای هم‌خوانی با سامانه دانشگاه؛ اجباری نیست."
          />
          <div className="stack-sm" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
            <SelectField
              label="رشته"
              value={form.majorId}
              onChange={(event) => update({ majorId: event.target.value })}
              error={errors.majorId}
              required
            >
              {db.majors.map((major) => (
                <option key={major.id} value={major.id}>
                  {major.name}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="سال ورود"
              value={form.entryYear}
              onChange={(event) => update({ entryYear: event.target.value })}
              error={errors.entryYear}
              required
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {toFa(year)}
                </option>
              ))}
            </SelectField>
          </div>
          <TextField
            label="رمز عبور"
            placeholder="حداقل ۸ کاراکتر"
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={(event) => update({ password: event.target.value })}
            error={errors.password}
            name="password"
            autoComplete="new-password"
            leadingIcon={<Lock size={17} />}
            trailing={
              <button
                type="button"
                className="input-wrap__action"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'مخفی‌سازی رمز' : 'نمایش رمز'}
                style={{ insetInlineStart: 'auto', insetInlineEnd: 6 }}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            }
            required
          />
          <TextField
            label="تکرار رمز عبور"
            placeholder="رمز عبور را دوباره وارد کنید"
            type={showPassword ? 'text' : 'password'}
            value={form.confirm}
            onChange={(event) => update({ confirm: event.target.value })}
            error={errors.confirm}
            autoComplete="new-password"
            leadingIcon={<Lock size={17} />}
            required
          />
          <div className="stack-sm" style={{ gap: 4 }}>
            <Checkbox
              checked={terms}
              onChange={setTerms}
              label="قوانین استفاده و سیاست حریم خصوصی را می‌پذیرم."
            />
            {errors.terms && <span className="field__error">{errors.terms}</span>}
          </div>
          <Button type="submit" size="lg" block trailingIcon={<ArrowLeft size={18} />}>
            ساخت حساب و شروع
          </Button>
          <p className="t-xs faint" style={{ textAlign: 'center', lineHeight: 1.8 }}>
            این نسخه محلی است؛ داده‌ها فقط در همین مرورگر ذخیره می‌شود، به سروری فرستاده نمی‌شود
            و امنیت احراز هویت واقعی ندارد.
          </p>
        </form>
      </section>

      <aside className="auth__visual">
        <img src={asset('campus.jpg')} alt="" className="auth__visual-image" aria-hidden />
        <div className="auth__visual-content">
          <h2 className="auth__visual-title">
            چند دقیقه برنامه‌ریزی،
            <br />
            یک ترم بدون استرس
          </h2>
          <ul className="stack-sm" style={{ gap: 10 }}>
            {[
              'تشخیص تداخل زمانی و پیش‌نیازها',
              'ساخت چند برنامه جایگزین',
              'خروجی Excel و PDF از برنامه هفتگی',
            ].map((item) => (
              <li key={item} className="row gap-2 t-sm">
                <span
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.18)',
                  }}
                >
                  <Check size={13} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div className="auth__features">
            <div className="auth__feature">
              <Layers size={20} />
              <span>چارت درسی</span>
            </div>
            <div className="auth__feature">
              <CalendarDays size={20} />
              <span>برنامه هفتگی</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
