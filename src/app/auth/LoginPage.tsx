import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Eye,
  EyeOff,
  GraduationCap,
  Home,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { Button, Checkbox, Modal, TextField, ThemeToggle } from '@/components/ui';
import { ROLE_LABELS } from '@/lib/types';

const schema = z.object({
  identifier: z.string().trim().min(3, 'نام کاربری یا ایمیل را وارد کنید'),
  password: z.string().min(4, 'رمز عبور باید حداقل ۴ کاراکتر باشد'),
});

export function LoginPage() {
  const { login, db, notify } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const demoAccounts = ['u-student', 'u-admin', 'u-supporter']
    .map((id) => db.users.find((user) => user.id === id))
    .filter((user): user is NonNullable<typeof user> => Boolean(user));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = schema.safeParse({ identifier, password });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      setFormError('');
      return;
    }
    setErrors({});
    setLoading(true);
    const result = login(parsed.data.identifier, parsed.data.password);
    setLoading(false);
    if (!result.ok) {
      setFormError(result.error ?? 'ورود ناموفق بود.');
      return;
    }
    const from = (location.state as { from?: string } | null)?.from;
    const target =
      result.user?.role === 'student'
        ? from ?? '/dashboard'
        : from && from.startsWith('/admin')
          ? from
          : '/admin';
    navigate(target, { replace: true });
  };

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
          <p className="auth__tagline">دستیار هوشمند انتخاب واحد دانشگاهی</p>
        </div>

        <div className="segmented" style={{ width: '100%', maxWidth: 380, margin: '0 auto' }} role="group">
          <button type="button" className="segmented__item is-active" style={{ flex: 1 }}>
            <Lock size={15} /> ورود به حساب
          </button>
          <Link
            to="/register"
            className="segmented__item"
            style={{ flex: 1, color: 'var(--color-text-muted)' }}
          >
            <Sparkles size={15} /> ثبت‌نام
          </Link>
        </div>

        <form className="auth__form" onSubmit={submit} noValidate>
          {formError && (
            <div className="notice notice--danger">
              <TriangleAlert size={16} className="notice__icon" />
              <span>{formError}</span>
            </div>
          )}
          <TextField
            label="نام کاربری یا ایمیل"
            placeholder="نام کاربری یا ایمیل خود را وارد کنید"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            error={errors.identifier}
            leadingIcon={<Mail size={17} />}
            autoComplete="username"
            inputMode="email"
          />
          <TextField
            label="رمز عبور"
            placeholder="رمز عبور خود را وارد کنید"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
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
            autoComplete="current-password"
          />
          <div className="auth__links">
            <Checkbox checked={remember} onChange={setRemember} label="مرا به خاطر بسپار" />
            <button
              type="button"
              className="t-xs fw-bold"
              style={{ color: 'var(--color-primary)' }}
              onClick={() => setForgotOpen(true)}
            >
              فراموشی رمز عبور؟
            </button>
          </div>
          <Button type="submit" size="lg" block loading={loading} trailingIcon={<ArrowLeft size={18} />}>
            ورود به حساب
          </Button>

          <div className="auth__divider">یا ورود با</div>
          <Button
            variant="secondary"
            block
            leadingIcon={<GraduationCap size={18} />}
            onClick={() =>
              notify('ورود با حساب دانشگاهی در نسخه محلی فعال نیست؛ به بک‌اند دانشگاه نیاز دارد.', 'info')
            }
          >
            حساب کاربری دانشگاهی
          </Button>
        </form>

        <div className="auth__demo" style={{ maxWidth: 380, margin: '0 auto', width: '100%' }}>
          <span className="auth__demo-title">
            <KeyRound size={14} /> حساب‌های نمایشی برای آزمون
          </span>
          {demoAccounts.map((account) => (
            <div key={account.id} className="auth__demo-row">
              <span className="stack-sm" style={{ gap: 0, textAlign: 'start' }}>
                <span className="fw-bold">{account.email}</span>
                <span className="faint">
                  {ROLE_LABELS[account.role]} — رمز: {account.password}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setIdentifier(account.email);
                  setPassword(account.password);
                  setErrors({});
                  setFormError('');
                }}
              >
                پر کردن
              </button>
            </div>
          ))}
        </div>
      </section>

      <aside className="auth__visual">
        <img src="/campus.png" alt="" className="auth__visual-image" aria-hidden />
        <div className="auth__visual-content">
          <h2 className="auth__visual-title">
            برنامه‌ریزی هوشمندانه
            <br />
            برای انتخاب واحد
          </h2>
          <div className="auth__features">
            {[
              { icon: Layers, label: 'مدیریت چارت درسی' },
              { icon: CalendarDays, label: 'تشخیص تداخل‌ها' },
              { icon: Sparkles, label: 'چند برنامه جایگزین' },
            ].map((item) => (
              <div key={item.label} className="auth__feature">
                <item.icon size={20} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
          <p className="t-xs" style={{ opacity: 0.75, lineHeight: 1.9 }}>
            نسخه محلی: اطلاعات در همین مرورگر ذخیره می‌شود. برای احراز هویت امن و همگام‌سازی بین
            دستگاه‌ها، بک‌اند و پایگاه داده مرکزی لازم است.
          </p>
        </div>
      </aside>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="بازیابی رمز عبور"
        subtitle="در نسخه محلی، بازیابی رمز به‌صورت خودکار انجام نمی‌شود"
        footer={
          <Button variant="primary" onClick={() => setForgotOpen(false)}>
            متوجه شدم
          </Button>
        }
      >
        <div className="stack">
          <p className="t-sm muted" style={{ lineHeight: 1.9 }}>
            برای بازیابی رمز عبور، با پشتیبانی سامانه تماس بگیرید یا از حساب مدیر، رمز کاربر را
            بازنشانی کنید. همچنین می‌توانید از حساب نمایشی دانشجو برای آزمون سامانه استفاده کنید.
          </p>
          <div className="notice notice--info">
            <ArrowRight size={16} className="notice__icon" />
            <span>نمونه: student@hamdars.ir با رمز 12345678</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
