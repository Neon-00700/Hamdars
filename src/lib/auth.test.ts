import { describe, expect, it } from 'vitest';
import { users } from './seed';
import { createSeedDatabase } from './seed';

describe('حساب‌های نمایشی', () => {
  it('حساب مدیر با نام کاربری admin و رمز qwerty وارد می‌شود', () => {
    const admin = users.find((item) => item.id === 'u-admin');
    expect(admin?.username).toBe('admin');
    expect(admin?.password).toBe('qwerty');
    expect(admin?.role).toBe('admin');
  });

  it('همه کاربران نام کاربری یکتا دارند', () => {
    const names = users.map((item) => item.username).filter(Boolean) as string[];
    expect(new Set(names).size).toBe(names.length);
  });

  it('ایمیل و شماره دانشجویی کاربران تکراری نیست', () => {
    const emails = users.map((item) => item.email.toLowerCase());
    const studentNos = users.map((item) => item.studentNo).filter(Boolean) as string[];
    expect(new Set(emails).size).toBe(emails.length);
    expect(new Set(studentNos).size).toBe(studentNos.length);
  });

  it('دانشجوی نمایشی برای پیش‌نمایش سایت وجود دارد', () => {
    expect(users.some((item) => item.role === 'student' && item.active)).toBe(true);
  });

  it('داده نمونه کامل ساخته می‌شود', () => {
    const db = createSeedDatabase();
    expect(db.users.length).toBeGreaterThan(4);
    expect(db.courses.length).toBeGreaterThan(0);
    expect(db.offerings.length).toBeGreaterThan(0);
  });
});
