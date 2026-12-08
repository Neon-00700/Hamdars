import { Link } from 'react-router-dom';
import { asset } from '@/lib/asset';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  GraduationCap,
  HardDrive,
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
    title: 'چارت درسی، دقیق و شخصی',
    text: 'چارت رسمی رشته را ببین، دروس گذرانده و در حال اخذ را علامت بزن و بدان چقدر تا فارغ‌التحصیلی مانده است.',
    items: ['چارت رسمی فقط خواندنی', 'چارت شخصی قابل ویرایش', 'پیش‌نیاز و هم‌نیاز هوشمند'],
  },
  {
    icon: Sparkles,
    title: 'پیشنهاد برنامه بهینه',
    text: 'موتور برنامه‌ریز ترکیب‌های بدون تداخل را می‌سازد و بر اساس روزهای آزاد، فاصله‌ها و ساعات دلخواه تو امتیاز می‌دهد.',
    items: ['بدون تداخل زمانی', 'کمترین روزهای حضور', 'چند برنامه پشتیبان'],
  },
  {
    icon: CalendarDays,
    title: 'برنامه هفتگی و کد ارائه',
    text: 'برنامه نهایی را با کد ارائه هر درس ببین، هفته زوج و فرد را جدا کن و خروجی Excel، PDF و تصویر بگیر.',
    items: ['نمای هفتگی و لیستی', 'هفته زوج و فرد', 'خروجی Excel، PDF و تصویر'],
  },
];

export function LandingPage() {
  const { user, db } = useApp();
  const activeTerm = db.terms.find((term) => term.active) ?? db.terms[0];
  const faculties = new Set(db.majors.map((major) => major.faculty)).size;
  const stats = [
    { label: 'درس در بانک درس', value: db.courses.length },
    { label: 'کد ارائه فعال', value: db.offerings.length },
    { label: 'رشته تحصیلی', value: db.majors.length },
    { label: 'دانشکده', value: faculties },
  ];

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
            <a href="#about">درباره هم‌درس</a>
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
          <div className="hero__media">
            <img src={asset('campus-wide.jpg')} alt="نمای دانشگاه" />
            <span className="hero__term">
              <CalendarDays size={14} />
              ترم تحصیلی: {activeTerm?.label ?? '۱۴۰۳-۲'}
            </span>
            <div className="hero__overlay" aria-hidden>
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

          <div className="hero__body">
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
            <div className="hero__points">
              <span>
                <HardDrive size={14} /> داده‌ها فقط روی دستگاه خودت
              </span>
              <span>
                <Check size={14} /> بدون نیاز به ایمیل یا شماره دانشجویی برای ورود
              </span>
            </div>
          </div>
        </section>

        <section className="landing-stats" aria-label="آمار سامانه">
          {stats.map((stat) => (
            <div key={stat.label} className="landing-stat">
              <span className="landing-stat__value num">{toFa(stat.value)}</span>
              <span className="landing-stat__label">{stat.label}</span>
            </div>
          ))}
        </section>

        <section id="features" className="stack" style={{ gap: 'var(--space-5)' }}>
          <div className="section-head">
            <span className="section-head__kicker">
              <Sparkles size={14} /> امکانات هم‌درس
            </span>
            <h2 className="section-head__title">هر آنچه برای انتخاب واحد لازم داری</h2>
            <p className="section-head__text">
              از بررسی چارت درسی تا خروجی برنامه هفتگی؛ همه در یک سامانه یکپارچه و روی همین دستگاه.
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

        <section id="how" className="card card--pad stack" style={{ gap: 'var(--space-5)' }}>
          <div className="section-head section-head--start">
            <h2 className="section-head__title">در سه گام آماده انتخاب واحد شو</h2>
            <p className="section-head__text">
              نیازی به ساختن فایل یا وارد کردن اطلاعات سامانه دانشگاه نیست؛ همه‌چیز داخل مرورگر
              خودت انجام می‌شود.
            </p>
          </div>
          <div className="landing-steps">
            {[
              {
                icon: BookOpen,
                title: 'رشته و چارتت را انتخاب کن',
                text: 'چارت رسمی رشته را ببین و دروس گذرانده را در چارت شخصی علامت بزن.',
              },
              {
                icon: Sparkles,
                title: 'برنامه‌ات را بساز',
                text: 'دروس را انتخاب کن و از موتور هوشمند، چند برنامه بدون تداخل بگیر.',
              },
              {
                icon: CalendarDays,
                title: 'کد ارائه را بردار',
                text: 'کدهای ارائه را کپی کن و در سامانه دانشگاه ثبت کن.',
              },
            ].map((step, index) => (
              <div key={step.title} className="landing-step">
                <div className="landing-step__head">
                  <span className="landing-step__icon">
                    <step.icon size={20} />
                  </span>
                  <span className="landing-step__num num">{toFa(index + 1)}</span>
                </div>
                <span className="landing-step__title">{step.title}</span>
                <span className="landing-step__text">{step.text}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="about" className="landing__about">
          <div className="landing__about-text">
            <h2 className="section-head__title">هم‌درس چیست؟</h2>
            <p>
              هم‌درس یک دستیار محلی برای دانشجویان است: چارت درسی را می‌فهمد، پیش‌نیازها را
              بررسی می‌کند، تداخل زمانی گروه‌ها را تشخیص می‌دهد و پیش از باز شدن سامانه دانشگاه،
              یک برنامه واقع‌بینانه با کد ارائه می‌سازد. هیچ داده‌ای به سرور فرستاده نمی‌شود و همه
              اطلاعات در حافظه مرورگر خودت می‌ماند؛ پس می‌توانی با خیال راحت امتحانش کنی.
            </p>
          </div>
          <div className="landing__cta">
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
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <div className="landing__footer-inner">
          <div className="row gap-2">
            <span className="brand__mark">
              <GraduationCap size={20} />
            </span>
            <span className="stack-sm" style={{ gap: 0, textAlign: 'start' }}>
              <span className="t-sm fw-bold">هم‌درس</span>
              <span className="t-xs faint">دستیار هوشمند انتخاب واحد</span>
            </span>
          </div>
          <p className="landing__footer-note">
            نسخه محلی ۱.۰ — اطلاعات در حافظه مرورگر (LocalStorage) ذخیره می‌شود، بین دستگاه‌ها
            همگام نمی‌شود و جایگزین سامانه رسمی دانشگاه نیست. کدهای ارائه را همیشه از سامانه
            دانشگاه تأیید بگیر.
          </p>
          <div className="landing__footer-links">
            <a href="#features">امکانات</a>
            <a href="#how">راهنما</a>
            <Link to="/login">ورود</Link>
            <Link to="/register">ثبت‌نام</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
