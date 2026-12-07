import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  DatabaseBackup,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Monitor,
  Moon,
  Palette,
  Save,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Modal,
  PageHeader,
  ProgressBar,
  SegmentedControl,
  SelectField,
  SettingRow,
  Tabs,
  TextField,
  Toggle,
} from '@/components/ui';
import { exportJsonFile } from '@/lib/export';
import { DAY_NAMES, ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/types';
import { formatJalaliLong } from '@/lib/jalali';
import { minutesToTime, toFa, durationLabel } from '@/lib/toFa';
import { courseUnits } from '@/lib/courses';

type TabId = 'profile' | 'general' | 'planning' | 'display' | 'data' | 'notifications';

export function SettingsPage() {
  const {
    user,
    db,
    settings,
    updateSettings,
    updatePlannerSettings,
    updateSearchSettings,
    updateNotificationSettings,
    updateProfile,
    changePassword,
    exportBackupData,
    importBackupData,
    resetAllData,
    notify,
  } = useApp();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<TabId>('profile');
  const [profile, setProfile] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    studentNo: user?.studentNo ?? '',
    majorId: user?.majorId ?? '',
    orientation: user?.orientation ?? '',
    entryYear: String(user?.entryYear ?? ''),
    phone: user?.phone ?? '',
  });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearAck, setClearAck] = useState(false);

  if (!user) return null;

  const chart = db.personalCharts.find((item) => item.userId === user.id);
  const totalUnits = (chart?.rows ?? []).reduce((sum, row) => {
    const course = db.courses.find((item) => item.id === row.courseId);
    return sum + (course ? courseUnits(course) : 0);
  }, 0);
  const passedUnits = (chart?.rows ?? [])
    .filter((row) => row.status === 'passed')
    .reduce((sum, row) => {
      const course = db.courses.find((item) => item.id === row.courseId);
      return sum + (course ? courseUnits(course) : 0);
    }, 0);
  const progress = totalUnits ? Math.round((passedUnits / totalUnits) * 100) : 0;

  const major = db.majors.find((item) => item.id === (profile.majorId || user.majorId));

  const saveProfile = () => {
    if (!profile.name.trim()) {
      notify('نام و نام خانوادگی را وارد کنید.', 'danger');
      return;
    }
    updateProfile({
      name: profile.name.trim(),
      email: profile.email.trim(),
      studentNo: profile.studentNo,
      majorId: profile.majorId || undefined,
      orientation: profile.orientation || undefined,
      entryYear: profile.entryYear ? Number(profile.entryYear) : undefined,
      phone: profile.phone,
    });
  };

  const submitPassword = () => {
    if (passwords.next !== passwords.confirm) {
      notify('تکرار رمز عبور مطابقت ندارد.', 'danger');
      return;
    }
    const result = changePassword(passwords.current, passwords.next);
    if (!result.ok) {
      notify(result.error ?? 'تغییر رمز ناموفق بود.', 'danger');
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    notify('رمز عبور تغییر کرد. (نسخه محلی)', 'success');
  };

  const handleBackup = () => {
    exportJsonFile(`hamdars-backup-${new Date().toISOString().slice(0, 10)}.json`, exportBackupData());
    notify('نسخه پشتیبان دانلود شد.', 'success');
  };

  const handleRestore = async (file: File) => {
    const text = await file.text();
    const result = importBackupData(text);
    if (result.ok) {
      notify('اطلاعات با موفقیت بازیابی شد.', 'success');
    } else {
      notify(result.error ?? 'بازیابی ناموفق بود.', 'danger');
    }
  };

  const tabs = [
    { id: 'profile' as TabId, label: 'اطلاعات کاربری', icon: <UserRound size={15} /> },
    { id: 'general' as TabId, label: 'تنظیمات عمومی', icon: <SettingsIcon size={15} /> },
    { id: 'planning' as TabId, label: 'برنامه‌ریزی و جستجو', icon: <CalendarDays size={15} /> },
    { id: 'display' as TabId, label: 'ظاهر و نمایش', icon: <Palette size={15} /> },
    { id: 'notifications' as TabId, label: 'اطلاع‌رسانی', icon: <Bell size={15} /> },
    { id: 'data' as TabId, label: 'مدیریت داده‌ها', icon: <DatabaseBackup size={15} /> },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="تنظیمات و حساب کاربری"
        icon={<SettingsIcon size={26} />}
        subtitle="مدیریت اطلاعات حساب، تنظیمات نمایش و ترجیحات سیستم"
        actions={
          <Badge tone="primary" size="lg" icon={<ShieldCheck size={13} />}>
            {ROLE_LABELS[user.role]}
          </Badge>
        }
      />

      <Card pad={false}>
        <div style={{ padding: 'var(--space-2) var(--space-4)' }}>
          <Tabs items={tabs} value={tab} onChange={setTab} ariaLabel="بخش‌های تنظیمات" />
        </div>
      </Card>

      {tab === 'profile' && (
        <div className="review-grid">
          <Card>
            <div className="row-between mb-4">
              <h2 className="card__title">
                <UserRound size={18} /> اطلاعات کاربری
              </h2>
              <Button variant="primary" size="sm" leadingIcon={<Save size={15} />} onClick={saveProfile}>
                ذخیره تغییرات
              </Button>
            </div>
            <div className="row gap-4 mb-4" style={{ flexWrap: 'wrap' }}>
              <Avatar name={user.name} size="xl" />
              <div className="stack-sm" style={{ gap: 2 }}>
                <span className="t-lg fw-black">{user.name}</span>
                <span className="t-xs muted">
                  {major?.name ?? 'بدون رشته'}
                  {profile.orientation ? ` — ${profile.orientation}` : ''}
                </span>
                <span className="t-xs faint num">
                  {user.studentNo ? `شماره دانشجویی ${toFa(user.studentNo)}` : ROLE_LABELS[user.role]}
                </span>
                <span className="t-xs faint">{ROLE_DESCRIPTIONS[user.role]}</span>
              </div>
            </div>
            <div className="form-grid">
              <TextField
                label="نام و نام خانوادگی"
                value={profile.name}
                onChange={(event) => setProfile((prev) => ({ ...prev, name: event.target.value }))}
              />
              <TextField
                label="ایمیل"
                value={profile.email}
                onChange={(event) => setProfile((prev) => ({ ...prev, email: event.target.value }))}
                type="email"
              />
              <TextField
                label="شماره دانشجویی"
                value={profile.studentNo}
                onChange={(event) => setProfile((prev) => ({ ...prev, studentNo: event.target.value }))}
                leadingIcon={<GraduationCap size={16} />}
              />
              <TextField
                label="شماره تماس"
                value={profile.phone}
                onChange={(event) => setProfile((prev) => ({ ...prev, phone: event.target.value }))}
                placeholder="۰۹۱۲…"
              />
              <SelectField
                label="رشته"
                value={profile.majorId}
                onChange={(event) =>
                  setProfile((prev) => ({
                    ...prev,
                    majorId: event.target.value,
                    orientation: db.majors.find((item) => item.id === event.target.value)?.orientations[0] ?? '',
                  }))
                }
              >
                <option value="">بدون رشته</option>
                {db.majors.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="گرایش"
                value={profile.orientation}
                onChange={(event) => setProfile((prev) => ({ ...prev, orientation: event.target.value }))}
              >
                <option value="">بدون گرایش</option>
                {(major?.orientations ?? []).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="سال ورود"
                value={profile.entryYear}
                onChange={(event) => setProfile((prev) => ({ ...prev, entryYear: event.target.value }))}
              >
                <option value="">—</option>
                {(major?.entryYears ?? [1400, 1401, 1402, 1403]).map((year) => (
                  <option key={year} value={year}>
                    {toFa(year)}
                  </option>
                ))}
              </SelectField>
              <TextField label="تاریخ عضویت" value={formatJalaliLong(user.createdAt)} readOnly disabled />
            </div>
          </Card>

          <div className="stack">
            <Card>
              <h2 className="card__title mb-4">
                <GraduationCap size={18} /> پیشرفت تحصیلی
              </h2>
              <ProgressBar value={progress} label="درصد گذراندن چارت" tone="success" />
              <div className="mini-stats mt-4">
                <div className="mini-stat">
                  <span className="mini-stat__label">واحد گذرانده</span>
                  <span className="mini-stat__value num">{toFa(passedUnits)}</span>
                </div>
                <div className="mini-stat">
                  <span className="mini-stat__label">کل چارت</span>
                  <span className="mini-stat__value num">{toFa(totalUnits)}</span>
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="card__title mb-4">
                <Lock size={18} /> تغییر رمز عبور
              </h2>
              <div className="stack-sm">
                <TextField
                  label="رمز عبور فعلی"
                  type={showPassword ? 'text' : 'password'}
                  value={passwords.current}
                  onChange={(event) => setPasswords((prev) => ({ ...prev, current: event.target.value }))}
                  trailing={
                    <button
                      type="button"
                      className="input-wrap__action"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label="نمایش رمز"
                      style={{ insetInlineStart: 'auto', insetInlineEnd: 6 }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
                <TextField
                  label="رمز عبور جدید"
                  type={showPassword ? 'text' : 'password'}
                  value={passwords.next}
                  onChange={(event) => setPasswords((prev) => ({ ...prev, next: event.target.value }))}
                />
                <TextField
                  label="تکرار رمز جدید"
                  type={showPassword ? 'text' : 'password'}
                  value={passwords.confirm}
                  onChange={(event) => setPasswords((prev) => ({ ...prev, confirm: event.target.value }))}
                />
                <Button variant="secondary" block onClick={submitPassword} leadingIcon={<Lock size={15} />}>
                  تغییر رمز عبور
                </Button>
                <p className="t-xs faint">
                  در نسخه محلی، رمز عبور فقط روی همین مرورگر ذخیره می‌شود و امنیت واقعی ندارد.
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'general' && (
        <div className="review-grid">
          <Card>
            <h2 className="card__title mb-4">
              <SettingsIcon size={18} /> تنظیمات عمومی
            </h2>
            <SettingRow title="بررسی خودکار پیش‌نیازها هنگام انتخاب درس" description="در صورت نبود پیش‌نیاز، هشدار نمایش داده می‌شود">
              <Toggle
                checked={settings.notifications.smartSuggestions}
                onChange={(value) => updateNotificationSettings({ smartSuggestions: value })}
              />
            </SettingRow>
            <SettingRow title="نمایش هشدار تداخل زمانی" description="تداخل‌ها در فهرست دروس و برنامه هفتگی مشخص می‌شوند">
              <Toggle
                checked={settings.search.showInactiveCourses}
                onChange={(value) => updateSearchSettings({ showInactiveCourses: value })}
              />
            </SettingRow>
            <SettingRow title="نمایش دروس غیرفعال در جستجو" description="دروس غیرفعال به‌طور پیش‌فرض نمایش داده نمی‌شوند">
              <Toggle
                checked={settings.search.showInactiveCourses}
                onChange={(value) => updateSearchSettings({ showInactiveCourses: value })}
              />
            </SettingRow>
            <SettingRow title="محدودکردن جستجو به رشته من" description="فقط دروس رشته شما و دروس عمومی نمایش داده می‌شوند">
              <Toggle
                checked={settings.search.preferredMajorOnly}
                onChange={(value) => updateSearchSettings({ preferredMajorOnly: value })}
              />
            </SettingRow>
            <SettingRow title="پنهان‌کردن گروه‌های دارای ظرفیت تکمیل" description="در فهرست دروس انتخاب واحد">
              <Toggle
                checked={settings.search.hideFullOfferings}
                onChange={(value) => updateSearchSettings({ hideFullOfferings: value })}
              />
            </SettingRow>
          </Card>

          <Card>
            <h2 className="card__title mb-4">
              <ShieldCheck size={18} /> محدودیت‌های نسخه محلی
            </h2>
            <ul className="stack-sm" style={{ gap: 8 }}>
              {[
                'اطلاعات فقط در همین مرورگر ذخیره می‌شود و بین دستگاه‌ها همگام نمی‌شود.',
                'نقش‌ها و حساب‌ها برای نمایش و آزمون هستند و احراز هویت امن ندارند.',
                'انتخاب واحد واقعی در سامانه دانشگاه انجام نمی‌شود؛ فقط کدهای ارائه آماده می‌شوند.',
                'افزونه مرورگر و اتصال مستقیم به سامانه دانشگاه در فاز دوم اضافه می‌شود.',
              ].map((item) => (
                <li key={item} className="t-xs muted" style={{ lineHeight: 1.9 }}>
                  • {item}
                </li>
              ))}
            </ul>
            <Button variant="soft" className="mt-4" onClick={handleBackup} leadingIcon={<Download size={15} />}>
              تهیه نسخه پشتیبان
            </Button>
          </Card>
        </div>
      )}

      {tab === 'planning' && (
        <div className="review-grid">
          <Card>
            <h2 className="card__title mb-4">
              <CalendarDays size={18} /> ترجیحات برنامه‌ریزی
            </h2>
            <div className="form-grid">
              <SelectField
                label="حداکثر روز حضور در هفته"
                value={String(settings.planner.maxDaysOnCampus)}
                onChange={(event) => updatePlannerSettings({ maxDaysOnCampus: Number(event.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6].map((value) => (
                  <option key={value} value={value}>
                    {toFa(value)} روز
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="حداکثر فاصله بین کلاس‌ها"
                value={String(settings.planner.maxGapMinutes)}
                onChange={(event) => updatePlannerSettings({ maxGapMinutes: Number(event.target.value) })}
              >
                {[60, 90, 120, 180, 240].map((value) => (
                  <option key={value} value={value}>
                    {durationLabel(value)}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="شروع مجاز کلاس‌ها"
                value={String(settings.planner.earliestStart / 60)}
                onChange={(event) => updatePlannerSettings({ earliestStart: Number(event.target.value) * 60 })}
              >
                {[8, 9, 10, 11, 12].map((hour) => (
                  <option key={hour} value={hour}>
                    {minutesToTime(hour * 60)}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="پایان مجاز کلاس‌ها"
                value={String(settings.planner.latestEnd / 60)}
                onChange={(event) => updatePlannerSettings({ latestEnd: Number(event.target.value) * 60 })}
              >
                {[14, 15, 16, 17, 18].map((hour) => (
                  <option key={hour} value={hour}>
                    {minutesToTime(hour * 60)}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="حداقل واحد"
                value={String(settings.planner.minUnits)}
                onChange={(event) => updatePlannerSettings({ minUnits: Number(event.target.value) })}
              >
                {[0, 6, 8, 10, 12, 14, 15, 16, 18].map((value) => (
                  <option key={value} value={value}>
                    {toFa(value)} واحد
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="حداکثر واحد"
                value={String(settings.planner.maxUnits)}
                onChange={(event) => updatePlannerSettings({ maxUnits: Number(event.target.value) })}
              >
                {[12, 15, 16, 18, 20, 21, 24].map((value) => (
                  <option key={value} value={value}>
                    {toFa(value)} واحد
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="field mt-4">
              <span className="field__label">ترجیح ساعات کلاس</span>
              <SegmentedControl
                items={[
                  { id: 'morning', label: 'صبح‌ها' },
                  { id: 'evening', label: 'بعدازظهرها' },
                  { id: 'any', label: 'بدون ترجیح' },
                ]}
                value={settings.planner.morningPreference}
                onChange={(value) =>
                  updatePlannerSettings({ morningPreference: value as 'morning' | 'evening' | 'any' })
                }
              />
            </div>
            <div className="field mt-4">
              <span className="field__label">روزهای ترجیحی</span>
              <div className="row-wrap gap-1">
                {DAY_NAMES.slice(0, 6).map((day, index) => (
                  <Checkbox
                    key={day}
                    checked={settings.planner.favoriteDays.includes(index)}
                    onChange={(checked) =>
                      updatePlannerSettings({
                        favoriteDays: checked
                          ? [...settings.planner.favoriteDays, index]
                          : settings.planner.favoriteDays.filter((value) => value !== index),
                      })
                    }
                    label={day}
                  />
                ))}
              </div>
            </div>
            <p className="t-xs faint mt-4">این تنظیمات در صفحه برنامه‌های جایگزین نیز قابل تغییر است.</p>
          </Card>

          <Card>
            <h2 className="card__title mb-4">
              <Search size={18} /> تنظیمات جستجو
            </h2>
            <SettingRow title="جستجوی هم‌زمان در کد ارائه و استاد" description="در فهرست دروس انتخاب واحد">
              <Badge tone="success">فعال</Badge>
            </SettingRow>
            <SettingRow title="محدودکردن نتایج به رشته من" description="دروس عمومی همیشه نمایش داده می‌شوند">
              <Toggle
                checked={settings.search.preferredMajorOnly}
                onChange={(value) => updateSearchSettings({ preferredMajorOnly: value })}
              />
            </SettingRow>
            <SettingRow title="پنهان‌کردن ظرفیت پر">
              <Toggle
                checked={settings.search.hideFullOfferings}
                onChange={(value) => updateSearchSettings({ hideFullOfferings: value })}
              />
            </SettingRow>
            <SettingRow title="نمایش دروس غیرفعال">
              <Toggle
                checked={settings.search.showInactiveCourses}
                onChange={(value) => updateSearchSettings({ showInactiveCourses: value })}
              />
            </SettingRow>
          </Card>
        </div>
      )}

      {tab === 'display' && (
        <div className="review-grid">
          <Card>
            <h2 className="card__title mb-4">
              <Palette size={18} /> حالت نمایش
            </h2>
            <div className="row-wrap gap-2">
              {[
                { id: 'light', label: 'روشن', icon: <Sun size={16} /> },
                { id: 'dark', label: 'تاریک', icon: <Moon size={16} /> },
                { id: 'system', label: 'سیستمی', icon: <Monitor size={16} /> },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`theme-option${settings.theme === option.id ? ' is-active' : ''}`}
                  onClick={() => updateSettings({ theme: option.id as 'light' | 'dark' | 'system' })}
                >
                  {option.icon}
                  <span>{option.label}</span>
                </button>
              ))}
            </div>

            <div className="field mt-6">
              <span className="field__label">اندازه متن</span>
              <div className="row gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => updateSettings({ fontSize: 'sm' })}
                  aria-label="کوچک‌تر"
                >
                  A−
                </Button>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={1}
                  value={settings.fontSize === 'sm' ? 0 : settings.fontSize === 'md' ? 1 : 2}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    updateSettings({ fontSize: value === 0 ? 'sm' : value === 1 ? 'md' : 'lg' });
                  }}
                  aria-label="اندازه متن"
                  className="range"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => updateSettings({ fontSize: 'lg' })}
                  aria-label="بزرگ‌تر"
                >
                  A+
                </Button>
              </div>
            </div>

            <SettingRow title="کاهش انیمیشن‌ها" description="برای استفاده طولانی‌تر و کاهش خستگی چشم">
              <Toggle checked={settings.reduceMotion} onChange={(value) => updateSettings({ reduceMotion: value })} />
            </SettingRow>
          </Card>

          <Card>
            <h2 className="card__title mb-4">
              <Monitor size={18} /> نمایش موبایل
            </h2>
            <p className="t-xs muted" style={{ lineHeight: 1.9 }}>
              در موبایل، جدول‌ها به کارت تبدیل می‌شوند، منوی پایین صفحه فعال می‌شود و برنامه هفتگی
              به‌صورت روز‌به‌روز نمایش داده می‌شود. عرض ۳۸۰ پیکسل پشتیبانی می‌شود.
            </p>
            <div className="stack-sm mt-4">
              {[
                'منوی پایین صفحه با پنج دسترسی اصلی',
                'کارت‌های لمسی با اندازه مناسب',
                'نمای روزبه‌روز برنامه هفتگی',
                'حذف بخش‌های غیرضروری در موبایل',
              ].map((item) => (
                <span key={item} className="checklist__item is-ok">
                  <ShieldCheck size={14} /> {item}
                </span>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="review-grid">
          <Card>
            <h2 className="card__title mb-4">
              <Bell size={18} /> تنظیمات اعلان
            </h2>
            <SettingRow title="دریافت اعلان‌های مهم (مانند شروع انتخاب واحد)" description="در بخش اعلان‌های سامانه">
              <Toggle
                checked={settings.notifications.selectionReminders}
                onChange={(value) => updateNotificationSettings({ selectionReminders: value })}
              />
            </SettingRow>
            <SettingRow title="دریافت پیشنهادهای هوشمند برنامه" description="زمانی که ترکیب بهتری پیدا شود">
              <Toggle
                checked={settings.notifications.smartSuggestions}
                onChange={(value) => updateNotificationSettings({ smartSuggestions: value })}
              />
            </SettingRow>
            <SettingRow title="اعلان تغییر وضعیت تیکت‌های پشتیبانی">
              <Toggle
                checked={settings.notifications.ticketUpdates}
                onChange={(value) => updateNotificationSettings({ ticketUpdates: value })}
              />
            </SettingRow>
            <SettingRow title="خلاصه ایمیلی هفتگی" description="در نسخه محلی ارسال نمی‌شود">
              <Toggle
                checked={settings.notifications.emailDigest}
                onChange={(value) => updateNotificationSettings({ emailDigest: value })}
              />
            </SettingRow>
          </Card>
          <Card>
            <h2 className="card__title mb-4">
              <Bell size={18} /> اعلان‌های اخیر
            </h2>
            <div className="stack-sm">
              {db.activities.slice(0, 5).map((activity) => (
                <div key={activity.id} className="list-tile">
                  <span className="icon-tile icon-tile--sm">
                    <Bell size={15} />
                  </span>
                  <span className="list-tile__text">
                    <span className="list-tile__title">{activity.action}</span>
                    <span className="list-tile__desc">{activity.target}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'data' && (
        <div className="review-grid">
          <Card>
            <h2 className="card__title mb-4">
              <DatabaseBackup size={18} /> مدیریت داده‌ها
            </h2>
            <div className="stack-sm">
              <Button variant="secondary" block leadingIcon={<Download size={16} />} onClick={handleBackup}>
                تهیه نسخه پشتیبان (JSON)
              </Button>
              <Button
                variant="secondary"
                block
                leadingIcon={<Upload size={16} />}
                onClick={() => fileRef.current?.click()}
              >
                بازیابی از نسخه پشتیبان
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleRestore(file);
                  event.target.value = '';
                }}
              />
              <Button
                variant="danger-soft"
                block
                leadingIcon={<Trash2 size={16} />}
                onClick={() => {
                  setClearAck(false);
                  setClearOpen(true);
                }}
              >
                پاک‌سازی همه اطلاعات
              </Button>
            </div>
            <p className="t-xs faint mt-4" style={{ lineHeight: 1.9 }}>
              نسخه پشتیبان شامل تمام داده‌های محلی است: کاربران، رشته‌ها، دروس، ارائه‌ها، چارت‌ها،
              برنامه‌ها و تیکت‌ها.
            </p>
          </Card>

          <Card>
            <h2 className="card__title mb-4">
              <DatabaseBackup size={18} /> وضعیت داده‌ها
            </h2>
            <div className="status-table">
              {[
                { label: 'کاربران', value: db.users.length },
                { label: 'رشته‌ها', value: db.majors.length },
                { label: 'دروس', value: db.courses.length },
                { label: 'ارائه‌ها', value: db.offerings.length },
                { label: 'چارت‌ها', value: db.curricula.length },
                { label: 'برنامه‌های من', value: db.plans.filter((plan) => plan.ownerId === user.id).length },
                { label: 'تیکت‌ها', value: db.tickets.length },
              ].map((row) => (
                <div key={row.label} className="status-row">
                  <span className="muted">{row.label}</span>
                  <span className="status-row__value">{toFa(row.value)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      <Modal
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="پاک‌سازی همه اطلاعات"
        subtitle="این عمل قابل بازگشت نیست"
        footer={
          <>
            <Button variant="secondary" onClick={() => setClearOpen(false)}>
              انصراف
            </Button>
            <Button
              variant="danger"
              disabled={!clearAck}
              onClick={() => {
                resetAllData();
                setClearOpen(false);
                notify('همه اطلاعات پاک شد و داده‌های نمونه بازیابی شدند.', 'info');
                navigate('/');
              }}
            >
              پاک کن و بازنشانی
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="notice notice--danger">
            <Trash2 size={16} className="notice__icon" />
            <span>
              تمام داده‌های محلی شامل کاربران، برنامه‌ها، چارت‌ها و تیکت‌ها حذف می‌شوند و داده‌های
              نمونه اولیه جایگزین می‌شود.
            </span>
          </div>
          <Checkbox checked={clearAck} onChange={setClearAck} label="از پاک‌سازی همه اطلاعات مطمئن هستم." />
        </div>
      </Modal>
    </div>
  );
}
