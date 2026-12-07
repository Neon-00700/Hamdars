import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  CalendarDays,
  Globe2,
  GraduationCap,
  Headphones,
  Home,
  Layers,
  Layers3,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MoreHorizontal,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { ROLE_LABELS, TICKET_STATUS_LABELS } from '@/lib/types';
import { timeAgo } from '@/lib/jalali';
import { toFa } from '@/lib/toFa';
import { Avatar, ThemeToggle, cn } from '@/components/ui';
import { useClickOutside } from '@/lib/hooks';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
}

function studentNav(): NavItem[] {
  return [
    { to: '/dashboard', label: 'داشبورد', icon: LayoutDashboard },
    { to: '/courses/select', label: 'انتخاب واحد', icon: Layers3 },
    { to: '/plans', label: 'برنامه‌های جایگزین', icon: ArrowLeftRight },
    { to: '/curriculum', label: 'چارت درسی', icon: Layers },
    { to: '/catalog', label: 'دروس و ارائه‌ها', icon: BookOpen },
    { to: '/schedule', label: 'برنامه هفتگی', icon: CalendarDays },
  ];
}

function staffNav(role: string): NavItem[] {
  const base: NavItem[] = [
    { to: '/admin', label: 'داشبورد مدیریت', icon: LayoutDashboard, end: true },
    { to: '/admin/majors', label: 'رشته‌ها', icon: GraduationCap },
    { to: '/admin/curricula', label: 'چارت‌ها', icon: Layers },
    { to: '/admin/courses', label: 'دروس', icon: BookOpen },
    { to: '/admin/offerings', label: 'کدهای ارائه', icon: Layers3 },
  ];
  if (role === 'admin' || role === 'edu_manager') {
    base.push({ to: '/admin/users', label: 'کاربران و نقش‌ها', icon: Users });
  }
  return base;
}

function mobileNav(): NavItem[] {
  return [
    { to: '/dashboard', label: 'خانه', icon: Home },
    { to: '/courses/select', label: 'انتخاب واحد', icon: Layers3 },
    { to: '/plans', label: 'برنامه‌ها', icon: ArrowLeftRight },
    { to: '/curriculum', label: 'چارت', icon: Layers },
  ];
}

function mobileStaffNav(): NavItem[] {
  return [
    { to: '/admin', label: 'داشبورد', icon: Home, end: true },
    { to: '/admin/offerings', label: 'ارائه‌ها', icon: Layers3 },
    { to: '/admin/courses', label: 'دروس', icon: BookOpen },
    { to: '/admin/users', label: 'کاربران', icon: Users },
  ];
}

export function AppShell() {
  const { user, logout, db, confirm, previewReturnId, startPreview, stopPreview } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [search, setSearch] = useState('');
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useClickOutside(userMenuRef, () => setUserMenu(false), userMenu);
  useClickOutside(notifRef, () => setNotifOpen(false), notifOpen);

  useEffect(() => {
    setDrawerOpen(false);
    setUserMenu(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  if (!user) return null;

  const isStudent = user.role === 'student';
  const isPreview = Boolean(previewReturnId) && isStudent;
  const demoStudent = db.users.find((item) => item.role === 'student' && item.active) ?? null;
  const navItems = isStudent ? studentNav() : staffNav(user.role);
  const bottomItems = isStudent ? mobileNav() : mobileStaffNav();

  const myTickets = db.tickets.filter((ticket) =>
    isStudent ? ticket.userId === user.id : true,
  );
  const unreadTickets = myTickets.filter((ticket) =>
    isStudent ? ticket.status === 'answered' : ticket.status === 'new',
  );
  const sidebarBadge = unreadTickets.length;

  const submitSearch = () => {
    const query = search.trim();
    if (!query) return;
    navigate(`${isStudent ? '/courses/select' : '/admin/courses'}?q=${encodeURIComponent(query)}`);
  };

  const openSite = () => {
    if (!demoStudent) {
      navigate('/dashboard');
      return;
    }
    startPreview(demoStudent.id);
    navigate('/dashboard');
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'خروج از حساب کاربری',
      message: 'اطلاعات ذخیره‌شده در این مرورگر باقی می‌ماند و در ورود بعدی در دسترس خواهد بود.',
      confirmLabel: 'خروج',
      tone: 'danger',
    });
    if (ok) {
      logout();
      navigate('/');
    }
  };

  const renderNav = (items: NavItem[]) =>
    items.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        className={({ isActive }) => cn('nav-item', isActive && 'is-active')}
      >
        <item.icon size={19} className="nav-item__icon" />
        <span>{item.label}</span>
        {item.to === '/support' && sidebarBadge > 0 && (
          <span className="nav-item__badge">{toFa(sidebarBadge)}</span>
        )}
      </NavLink>
    ));

  return (
    <div className="shell">
      <header className="shell__header">
        <button
          type="button"
          className="icon-btn only-mobile"
          onClick={() => setDrawerOpen(true)}
          aria-label="باز کردن منو"
        >
          <Menu size={20} />
        </button>

        <Link to={isStudent ? '/dashboard' : '/admin'} className="brand">
          <span className="brand__mark">
            <GraduationCap size={22} />
          </span>
          <span className="stack-sm" style={{ gap: 0 }}>
            <span className="brand__name">هم‌درس</span>
            <span className="brand__sub hide-mobile">
              {isStudent ? 'دستیار هوشمند انتخاب واحد' : 'سامانه مدیریت آموزشی'}
            </span>
          </span>
        </Link>

        <div className="header__search">
          <div className="input-wrap">
            <span className="input-wrap__icon">
              <Search size={17} />
            </span>
            <input
              className="input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitSearch();
              }}
              placeholder={isStudent ? 'جستجو در دروس، استاد و کد ارائه…' : 'جستجو در دروس و کدهای ارائه…'}
              aria-label="جستجوی سراسری"
              style={{ borderRadius: 'var(--radius-full)', background: 'var(--color-surface-alt)' }}
            />
          </div>
        </div>

        {!isStudent && (
          <button type="button" className="header__site-link" onClick={openSite}>
            <Globe2 size={16} />
            <span className="hide-mobile">مشاهده سایت</span>
          </button>
        )}

        <div className="header__actions">
          <ThemeToggle />
          <div style={{ position: 'relative' }} ref={notifRef}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setNotifOpen((value) => !value)}
              aria-label="اعلان‌ها"
              aria-expanded={notifOpen}
            >
              <Bell size={19} />
              {myTickets.length > 0 && <span className="icon-btn__dot" />}
            </button>
            {notifOpen && (
              <div
                className="popover"
                style={{ insetInlineEnd: 0, top: 'calc(100% + 10px)', width: 320 }}
              >
                <p className="popover__title">اعلان‌های اخیر</p>
                {myTickets.slice(0, 4).map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    className="popover__item"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate(`/support/${ticket.id}`);
                    }}
                  >
                    <LifeBuoy size={15} />
                    <span className="grow ellipsis">{ticket.subject}</span>
                    <span className="t-xs faint">{TICKET_STATUS_LABELS[ticket.status]}</span>
                  </button>
                ))}
                {!myTickets.length && (
                  <p className="t-xs muted" style={{ padding: '10px 8px' }}>
                    اعلان جدیدی ندارید.
                  </p>
                )}
              </div>
            )}
          </div>

          <div style={{ position: 'relative' }} ref={userMenuRef}>
            <button
              type="button"
              className="header__user"
              onClick={() => setUserMenu((value) => !value)}
              aria-expanded={userMenu}
              aria-label="منوی کاربری"
            >
              <Avatar name={user.name} size="sm" />
              <span className="stack-sm hide-mobile" style={{ gap: 0, textAlign: 'start' }}>
                <span className="t-sm fw-bold ellipsis" style={{ maxWidth: 130 }}>
                  {user.name}
                </span>
                <span className="t-xs faint">{ROLE_LABELS[user.role]}</span>
              </span>
            </button>
            {userMenu && (
              <div className="popover" style={{ insetInlineEnd: 0, top: 'calc(100% + 10px)', width: 240 }}>
                <div className="popover__header">
                  <Avatar name={user.name} size="sm" />
                  <div className="stack-sm" style={{ gap: 0 }}>
                    <span className="t-sm fw-bold">{user.name}</span>
                    <span className="t-xs faint">{user.email}</span>
                  </div>
                </div>
                <Link to="/settings" className="popover__item">
                  <Settings size={15} /> تنظیمات و حساب کاربری
                </Link>
                {!isStudent && (
                  <Link to="/admin" className="popover__item">
                    <ShieldCheck size={15} /> پنل مدیریت
                  </Link>
                )}
                {!isStudent && demoStudent && (
                  <button
                    type="button"
                    className="popover__item"
                    onClick={() => {
                      setUserMenu(false);
                      openSite();
                    }}
                  >
                    <Globe2 size={15} /> مشاهده سایت با حساب دانشجو
                  </button>
                )}
                <Link to="/support" className="popover__item">
                  <Headphones size={15} /> پشتیبانی
                </Link>
                <div className="popover__divider" />
                <button type="button" className="popover__item popover__item--danger" onClick={() => void handleLogout()}>
                  <LogOut size={15} /> خروج از حساب
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {isPreview && (
        <div className="preview-bar" role="status">
          <span className="preview-bar__dot" />
          <span className="grow">
            حالت پیش‌نمایش — سایت را با حساب دانشجو «{user.name}» می‌بینی.
          </span>
          <button type="button" className="preview-bar__btn" onClick={stopPreview}>
            بازگشت به پنل مدیریت
          </button>
        </div>
      )}

      <div className="shell__body">
        <aside className="sidebar" aria-label="منوی اصلی">
          <nav className="sidebar__nav">{renderNav(navItems)}</nav>
          <div className="sidebar__divider" />
          <nav className="sidebar__nav">
            <NavLink
              to="/support"
              className={({ isActive }) => cn('nav-item', isActive && 'is-active')}
            >
              <Headphones size={19} className="nav-item__icon" />
              <span>پشتیبانی</span>
              {sidebarBadge > 0 && <span className="nav-item__badge">{toFa(sidebarBadge)}</span>}
            </NavLink>
            {!isStudent && (
              <button type="button" className="nav-item" onClick={openSite}>
                <Globe2 size={19} className="nav-item__icon" />
                <span>مشاهده سایت</span>
              </button>
            )}
            <NavLink
              to="/settings"
              className={({ isActive }) => cn('nav-item', isActive && 'is-active')}
            >
              <Settings size={19} className="nav-item__icon" />
              <span>مدیریت و تنظیمات</span>
            </NavLink>
          </nav>
          <div className="sidebar__footer">
            <span className="sidebar__footer-mark">
              <GraduationCap size={24} />
            </span>
            <p className="t-xs fw-bold">هم‌درس</p>
            <p className="t-xs faint" style={{ lineHeight: 1.6 }}>
              برنامه‌ات را قبل از انتخاب واحد آماده کن
            </p>
          </div>
        </aside>

        <main className="shell__main" id="main-content">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="ناوبری موبایل">
        {bottomItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cn('bottom-nav__item', isActive && 'is-active')}
          >
            <span className="bottom-nav__icon">
              <item.icon size={20} />
            </span>
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button type="button" className="bottom-nav__item" onClick={() => setDrawerOpen(true)}>
          <span className="bottom-nav__icon">
            <MoreHorizontal size={20} />
          </span>
          <span>بیشتر</span>
        </button>
      </nav>

      {drawerOpen && (
        <>
          <div className="mobile-drawer__scrim" onClick={() => setDrawerOpen(false)} role="presentation" />
          <aside className="mobile-drawer" aria-label="منوی موبایل">
            <div className="row-between">
              <span className="brand">
                <span className="brand__mark">
                  <GraduationCap size={20} />
                </span>
                <span className="brand__name">هم‌درس</span>
              </span>
              <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="بستن منو">
                <X size={18} />
              </button>
            </div>
            <div className="mobile-drawer__user">
              <Avatar name={user.name} />
              <div className="stack-sm" style={{ gap: 0 }}>
                <span className="t-sm fw-bold">{user.name}</span>
                <span className="t-xs faint">
                  {ROLE_LABELS[user.role]}
                  {user.studentNo ? ` • ${user.studentNo}` : ''}
                </span>
              </div>
            </div>
            <nav className="sidebar__nav">{renderNav(navItems)}</nav>
            <div className="sidebar__divider" />
            <nav className="sidebar__nav">
              <NavLink to="/support" className={({ isActive }) => cn('nav-item', isActive && 'is-active')}>
                <Headphones size={19} className="nav-item__icon" />
                <span>پشتیبانی</span>
                {sidebarBadge > 0 && <span className="nav-item__badge">{toFa(sidebarBadge)}</span>}
              </NavLink>
              <NavLink to="/settings" className={({ isActive }) => cn('nav-item', isActive && 'is-active')}>
                <Settings size={19} className="nav-item__icon" />
                <span>مدیریت و تنظیمات</span>
              </NavLink>
              <button type="button" className="nav-item" onClick={() => void handleLogout()}>
                <LogOut size={19} className="nav-item__icon" />
                <span>خروج از حساب</span>
              </button>
            </nav>
            <p className="t-xs faint" style={{ marginTop: 'auto', textAlign: 'center' }}>
              نسخه محلی — {timeAgo(new Date().toISOString())}
            </p>
          </aside>
        </>
      )}
    </div>
  );
}
