import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  GraduationCap,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { Button, ThemeToggle } from '@/components/ui';
import { toFa } from '@/lib/toFa';

const FEATURES = [
  {
    icon: Layers,
    title: 'مدیریت چارت درسی',
    text: 'چارت رسمی رشته‌ات را ببین، وضعیت دروس گذرانده و باقی‌مانده را ثبت کن و مسیر فارغ‌التحصیلی را دقیق بشناس.',
    items: ['چارت رسمی و شخصی مستقل', 'پیش‌نیاز و هم‌نیاز هوشمند', 'پیشنهاد دروس ترم بعد'],
  },
  {
    icon: Sparkles,
    title: 'پیشنهاد برنامه بهینه',
    text: 'موتور برنامه‌ریز ترکیب‌های بدون تداخل را پیدا می‌کند و بر اساس روزهای آزاد و ساعات دلخواه تو امتیاز می‌دهد.',
    items: ['بدون تداخل زمانی', 'کمترین روزهای حضور', 'کمترین فاصله بین کلاس‌ها'],
  },
  {
    icon: CalendarDays,
    title: 'برنامه هفتگی هوشمند',
    text: 'برنامه نهایی را با کد ارائه هر درس ببین، گروه پشتیبان انتخاب کن و خروجی Excel، PDF و تصویر بگیر.',
    items: ['نمای هفتگی و لیستی', 'هفته زوج و فرد', 'خروجی Excel، PDF و تصویر'],
  },
];

export function LandingPage() {
  const { user, db } = useApp();
  const stats = {
    courses: db.courses.length,
    offerings: db.offerings.length,
    majors: db.majors.length,
  };

  return (
    <div className="landing">
      <header className="landing__header">
        <div className="landing__nav">
          <Link to="/" className="brand">
            <span className="brand__mark">
              <GraduationCap size={22} />
            </span>
            <span className="stack-sm" style={{ gap: 0 }}>
              <span className="brand__name">هم‌درس</span>
              <span className="brand__sub">دستیار هوشمند انتخاب واحد</span>
            </span>
          </Link>
          <nav className="landing__links" aria-label="ناوبری سایت">
            <a href="#features">امکانات</a>
            <a href="#how">راهنمای استفاده</a>
            <a href="#about">درباره ما</a>
          </nav>
          <div className="landing__actions">
            <ThemeToggle compact />
            {user ? (
              <Link to={user.role === 'student' ? '/dashboard' : '/admin'}>
                <Button variant="primary" leadingIcon={<ArrowLeft size={17} />}>
                  ورود به داشبورد
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hide-mobile">
                  <Button variant="secondary">ورود</Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" leadingIcon={<CalendarDays size={17} />}>
                    شروع برنامه‌ریزی
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="landing__main">
        <section className="hero">
          <div className="stack-lg" style={{ gap: 'var(--space-4)' }}>
            <span className="hero__eyebrow">
              <Sparkles size={14} /> دستیار هوشمند انتخاب واحد
            </span>
            <h1 className="hero__title">
              برنامه‌ریزی دروس،
              <br />
              <em>قبل از انتخاب واحد</em>
            </h1>
            <p className="hero__text">
              هم‌درس به تو کمک می‌کند قبل از باز شدن سامانه انتخاب واحد، دروس ترم را بچینی، تداخل‌ها
              را ببینی، گروه‌های پشتیبان انتخاب کنی و با کد ارائه آماده به سامانه دانشگاه بروی.
            </p>
            <div className="hero__actions">
              <Link to={user ? '/courses/select' : '/register'}>
                <Button variant="primary" size="lg" leadingIcon={<CalendarDays size={19} />}>
                  شروع برنامه‌ریزی
                </Button>
              </Link>
              <a href="#features">
                <Button variant="secondary" size="lg">
                  آشنایی با امکانات
                </Button>
              </a>
            </div>
            <div className="row-wrap t-xs muted gap-4">
              <span className="row gap-1">
                <Check size={14} color="var(--color-success)" /> {toFa(stats.courses)} درس در بانک درس
              </span>
              <span className="row gap-1">
                <Check size={14} color="var(--color-success)" /> {toFa(stats.offerings)} کد ارائه
              </span>
              <span className="row gap-1">
                <Check size={14} color="var(--color-success)" /> {toFa(stats.majors)} رشته فعال
              </span>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__image">
              <img src="/campus.png" alt="نمای دانشگاه" />
            </div>
            <div className="hero__overlay">
              <div className="hero__overlay-title">
                <span className="row gap-1">
                  <CalendarDays size={14} /> نمونه برنامه هفتگی
                </span>
                <span className="badge badge--success">
                  <Check size={11} /> بدون تداخل
                </span>
              </div>
              <div className="hero__slots">
                <span className="hero__slot" style={{ background: 'var(--course-2-bg)', color: 'var(--course-2-fg)' }}>
                  برنامه‌نویسی
                </span>
                <span className="hero__slot">۸:۰۰</span>
                <span className="hero__slot">۱۰:۰۰</span>
                <span className="hero__slot" style={{ background: 'var(--course-3-bg)', color: 'var(--course-3-fg)' }}>
                  ساختمان داده
                </span>
                <span className="hero__slot" />
                <span className="hero__slot">۱۲:۰۰</span>
                <span className="hero__slot" />
                <span className="hero__slot" style={{ background: 'var(--course-6-bg)', color: 'var(--course-6-fg)' }}>
                  پایگاه داده
                </span>
                <span className="hero__slot">۱۴:۰۰</span>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="stack" style={{ gap: 'var(--space-4)' }}>
          <div className="stack-sm" style={{ textAlign: 'center', alignItems: 'center' }}>
            <h2 className="t-xl fw-black">هر آنچه برای انتخاب واحد لازم داری</h2>
            <p className="t-sm muted" style={{ maxWidth: '56ch' }}>
              از بررسی چارت درسی تا خروجی برنامه هفتگی؛ همه در یک سامانه یکپارچه.
            </p>
          </div>
          <div className="feature-grid">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="feature-card">
                <span className="feature-card__icon">
                  <feature.icon size={26} />
                </span>
                <h3 className="feature-card__title">{feature.title}</h3>
                <p className="feature-card__text">{feature.text}</p>
                <ul className="feature-card__list">
                  {feature.items.map((item) => (
                    <li key={item}>
                      <Check size={14} /> {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="card card--pad stack" style={{ gap: 'var(--space-4)' }}>
          <h2 className="t-lg fw-black">در سه گام آماده انتخاب واحد شو</h2>
          <div className="feature-grid">
            {[
              { icon: BookOpen, title: '۱. رشته و چارتت را انتخاب کن', text: 'چارت رسمی رشته را ببین و دروس گذرانده را علامت بزن.' },
              { icon: Sparkles, title: '۲. برنامه‌ات را بساز', text: 'دروس را انتخاب کن و از موتور هوشمند پیشنهاد بگیر.' },
              { icon: CalendarDays, title: '۳. کد ارائه را بردار', text: 'کدهای ارائه را کپی کن و در سامانه دانشگاه ثبت کن.' },
            ].map((step) => (
              <div key={step.title} className="row" style={{ alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                <span className="icon-tile">
                  <step.icon size={20} />
                </span>
                <div className="stack-sm" style={{ gap: 2 }}>
                  <span className="t-sm fw-bold">{step.title}</span>
                  <span className="t-xs muted">{step.text}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="about" className="landing__cta">
          <div>
            <h2>همین حالا برنامه ترمت را آماده کن</h2>
            <p>ثبت‌نام سریع است و داده‌ها در همین مرورگر ذخیره می‌شوند.</p>
          </div>
          <div className="row gap-2">
            <Link to="/register">
              <Button variant="secondary" size="lg" leadingIcon={<Users size={18} />}>
                ساخت حساب دانشجویی
              </Button>
            </Link>
            <Link to="/login">
              <Button
                size="lg"
                style={{ background: 'rgba(255,255,255,0.16)', boxShadow: 'none' }}
                leadingIcon={<ArrowLeft size={18} />}
              >
                ورود
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <p>
          هم‌درس — نسخه محلی ۱.۰ • داده‌ها روی همین مرورگر ذخیره می‌شوند و بین دستگاه‌ها همگام
          نمی‌شوند.
        </p>
      </footer>
    </div>
  );
}
