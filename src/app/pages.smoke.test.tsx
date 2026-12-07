/* ==========================================================================
   آزمون دودی رندر همه صفحه‌ها
   هدف: مطمئن شویم هیچ صفحه‌ای در رندر اولیه خطا نمی‌دهد و خروجی خالی نیست.
   ========================================================================== */

import { describe, expect, it } from 'vitest';
import { createElement, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AppProvider } from '@/store/AppContext';
import { createSeedDatabase } from '@/lib/seed';
import { persistDatabase, persistSession, clearStorage } from '@/lib/storage';
import { LandingPage } from '@/app/public/LandingPage';
import { LoginPage } from '@/app/auth/LoginPage';
import { RegisterPage } from '@/app/auth/RegisterPage';
import { DashboardPage } from '@/app/dashboard/DashboardPage';
import { CurriculumPage } from '@/app/curriculum/CurriculumPage';
import { SelectCoursesPage } from '@/app/courses/SelectCoursesPage';
import { ReviewPage } from '@/app/courses/ReviewPage';
import { PlansPage } from '@/app/plans/PlansPage';
import { SchedulePage } from '@/app/schedule/SchedulePage';
import { CatalogPage } from '@/app/catalog/CatalogPage';
import { SettingsPage } from '@/app/settings/SettingsPage';
import { SupportPage } from '@/app/support/SupportPage';
import { SupportDetailPage } from '@/app/support/SupportDetailPage';
import { AdminHome } from '@/app/admin/AdminHome';
import { MajorsPage } from '@/app/admin/MajorsPage';
import { CurriculaPage } from '@/app/admin/CurriculaPage';
import { CoursesAdminPage } from '@/app/admin/CoursesAdminPage';
import { OfferingsAdminPage } from '@/app/admin/OfferingsAdminPage';
import { UsersAdminPage } from '@/app/admin/UsersAdminPage';
import { DesignPage } from '@/app/design/DesignPage';

/* --- محیط مرورگر ساده --- */
const store = new Map<string, string>();
const localStorageStub = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, String(value)),
  removeItem: (key: string) => void store.delete(key),
  clear: () => store.clear(),
  key: (index: number) => [...store.keys()][index] ?? null,
  get length() {
    return store.size;
  },
};

const matchMediaStub = (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => undefined,
  removeListener: () => undefined,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  dispatchEvent: () => false,
});

const g = globalThis as unknown as Record<string, unknown>;
g.localStorage = localStorageStub;
g.window = {
  localStorage: localStorageStub,
  matchMedia: matchMediaStub,
  innerWidth: 1280,
  innerHeight: 900,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  scrollTo: () => undefined,
};

function render(element: ReactElement, path = '/') {
  return renderToString(
    createElement(
      MemoryRouter,
      { initialEntries: [path] },
      createElement(AppProvider, null, element),
    ),
  );
}

function seedAs(userId: string) {
  store.clear();
  persistDatabase(createSeedDatabase());
  persistSession(userId);
}

const studentPages: Array<[string, () => ReactElement, string, string]> = [
  ['داشبورد', () => createElement(DashboardPage), '/dashboard', 'واحد'],
  ['چارت درسی', () => createElement(CurriculumPage), '/curriculum', 'چارت درسی رشته'],
  ['انتخاب واحد', () => createElement(SelectCoursesPage), '/courses/select', 'انتخاب واحد'],
  ['بازبینی انتخاب', () => createElement(ReviewPage), '/courses/review', 'مرور نهایی انتخاب واحد'],
  ['برنامه‌ها', () => createElement(PlansPage), '/plans', 'برنامه‌های جایگزین'],
  ['برنامه هفتگی', () => createElement(SchedulePage), '/schedule', 'برنامه هفتگی'],
  ['کاتالوگ دروس', () => createElement(CatalogPage), '/catalog', 'دروس و ارائه‌ها'],
  ['تنظیمات', () => createElement(SettingsPage), '/settings', 'تنظیمات و حساب کاربری'],
  ['پشتیبانی', () => createElement(SupportPage), '/support', 'پشتیبانی'],
  ['طراحی', () => createElement(DesignPage), '/design', 'سیستم طراحی هم‌درس'],
];

const adminPages: Array<[string, () => ReactElement, string, string]> = [
  ['داشبورد مدیر', () => createElement(AdminHome), '/admin', 'پنل مدیریت'],
  ['مدیریت رشته‌ها', () => createElement(MajorsPage), '/admin/majors', 'مدیریت رشته‌ها'],
  ['مدیریت چارت‌ها', () => createElement(CurriculaPage), '/admin/curricula', 'مدیریت چارت‌ها'],
  ['مدیریت دروس', () => createElement(CoursesAdminPage), '/admin/courses', 'مدیریت دروس'],
  ['مدیریت ارائه‌ها', () => createElement(OfferingsAdminPage), '/admin/offerings', 'مدیریت کدهای ارائه'],
  ['مدیریت کاربران', () => createElement(UsersAdminPage), '/admin/users', 'کاربران و نقش‌ها'],
];

describe('رندر صفحه‌های عمومی', () => {
  it.each([
    ['صفحه معرفی', () => createElement(LandingPage)],
    ['ورود', () => createElement(LoginPage)],
    ['ثبت‌نام', () => createElement(RegisterPage)],
  ])('%s بدون خطا رندر می‌شود', (_label, page) => {
    clearStorage();
    const html = render(page());
    expect(html.length).toBeGreaterThan(300);
  });
});

describe('رندر صفحه‌های دانشجو', () => {
  it.each(studentPages)('%s بدون خطا رندر می‌شود', (_label, page, path, expected) => {
    seedAs('u-student');
    const html = render(page(), path);
    expect(html.length).toBeGreaterThan(800);
    expect(html).toContain(expected);
  });
});

describe('رندر صفحه‌های مدیریت', () => {
  it.each(adminPages)('%s بدون خطا رندر می‌شود', (_label, page, path, expected) => {
    seedAs('u-admin');
    const html = render(page(), path);
    expect(html.length).toBeGreaterThan(800);
    expect(html).toContain(expected);
  });
});

describe('جزئیات تیکت', () => {
  it('با شناسه تیکت رندر می‌شود', () => {
    seedAs('u-student');
    const html = renderToString(
      createElement(
        MemoryRouter,
        { initialEntries: ['/support/T-3221'] },
        createElement(
          AppProvider,
          null,
          createElement(
            Routes,
            null,
            createElement(Route, { path: '/support/:ticketId', element: createElement(SupportDetailPage) }),
          ),
        ),
      ),
    );
    expect(html).toContain('خطا در انتخاب واحد');
    expect(html).toContain('کد ارائه نامعتبر است');
  });
});
