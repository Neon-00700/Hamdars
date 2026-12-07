import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BookOpen,
  CalendarDays,
  GraduationCap,
  Layers3,
  Plus,
  Send,
  Sparkles,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Accordion,
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  DataTable,
  EmptyState,
  IconButton,
  Modal,
  PageHeader,
  ProgressBar,
  SearchField,
  SectionCard,
  SegmentedControl,
  SelectField,
  SettingRow,
  Skeleton,
  StatCard,
  StatusBadge,
  Tabs,
  TextAreaField,
  TextField,
  ThemeToggle,
  Toggle,
  Avatar,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import { UnitCounter } from '@/components/domain/UnitCounter';
import { CodeChip } from '@/components/domain/CodeChip';
import { ConflictAlert } from '@/components/domain/ConflictAlert';
import { WeeklyGrid } from '@/components/domain/WeeklyGrid';
import { buildEntries } from '@/lib/entries';
import { toFa } from '@/lib/toFa';
import type { Course } from '@/lib/types';

export function DesignPage() {
  const { db, notify } = useApp();
  const [tab, setTab] = useState('buttons');
  const [segment, setSegment] = useState('a');
  const [text, setText] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [check, setCheck] = useState(true);
  const [toggle, setToggle] = useState(true);
  const [search, setSearch] = useState('');

  const demoEntries = buildEntries(
    db.offerings.slice(0, 4).map((offering) => ({
      courseId: offering.courseId,
      offeringId: offering.id,
      backupOfferingIds: [],
    })),
    db.courses,
    db.offerings,
  );

  const columns: Column<Course> [] = [
    { key: 'code', header: 'کد', width: '90px', render: (row) => <span className="num">{toFa(row.code)}</span> },
    { key: 'name', header: 'نام درس', render: (row) => <span className="fw-bold">{row.name}</span> },
    {
      key: 'units',
      header: 'واحد',
      render: (row) => <span className="num">{toFa(row.theoryUnits + row.practicalUnits)}</span>,
    },
    {
      key: 'status',
      header: 'وضعیت',
      render: () => <StatusBadge status="passed" label="گذرانده" />,
    },
  ];

  return (
    <div className="landing" style={{ minHeight: '100vh' }}>
      <header className="landing__header">
        <div className="landing__nav">
          <Link to="/" className="brand">
            <span className="brand__mark">
              <GraduationCap size={22} />
            </span>
            <span className="stack-sm" style={{ gap: 0 }}>
              <span className="brand__name">هم‌درس</span>
              <span className="brand__sub">صفحه طراحی و کامپوننت‌ها</span>
            </span>
          </Link>
          <div className="landing__actions">
            <ThemeToggle />
            <Link to="/">
              <Button variant="secondary" leadingIcon={<ArrowLeft size={16} />}>
                بازگشت
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="landing__main">
        <PageHeader
          title="سیستم طراحی هم‌درس"
          icon={<Sparkles size={24} />}
          subtitle="نمایش همه کامپوننت‌های مشترک پروژه در یک صفحه — مرجع یکپارچگی بصری"
        />

        <Card>
          <Tabs
            items={[
              { id: 'buttons', label: 'دکمه‌ها و فرم‌ها' },
              { id: 'data', label: 'داده و نمایش' },
              { id: 'domain', label: 'کامپوننت‌های دامنه' },
              { id: 'theme', label: 'رنگ و توکن' },
            ]}
            value={tab}
            onChange={setTab}
          />
        </Card>

        {tab === 'buttons' && (
          <>
            <SectionCard title="دکمه‌ها" icon={<Plus size={18} />} subtitle="همه حالت‌ها و اندازه‌ها">
              <div className="row-wrap gap-2">
                <Button variant="primary">دکمه اصلی</Button>
                <Button variant="secondary">دکمه ثانویه</Button>
                <Button variant="soft">دکمه ملایم</Button>
                <Button variant="ghost">دکمه شفاف</Button>
                <Button variant="danger">حذف</Button>
                <Button variant="danger-soft">حذف ملایم</Button>
                <Button variant="success-soft">تأیید شده</Button>
                <Button variant="outline-primary">دور خط</Button>
                <Button disabled>غیرفعال</Button>
                <Button loading>در حال ذخیره</Button>
              </div>
              <div className="row-wrap gap-2 mt-4">
                <Button size="sm" variant="primary">
                  کوچک
                </Button>
                <Button variant="primary">متوسط</Button>
                <Button size="lg" variant="primary">
                  بزرگ
                </Button>
                <IconButton label="افزودن" icon={<Plus size={18} />} variant="primary" />
                <IconButton label="حذف" icon={<Trash2 size={18} />} variant="danger-soft" />
                <IconButton label="ارسال" icon={<Send size={18} />} variant="ghost" />
              </div>
            </SectionCard>

            <SectionCard title="فرم‌ها" icon={<BookOpen size={18} />} subtitle="ورودی‌ها، انتخاب‌ها و حالت‌های خطا">
              <div className="form-grid">
                <TextField label="نام و نام خانوادگی" placeholder="مثال: علی رضایی" />
                <TextField label="شماره دانشجویی" value="401234567" readOnly disabled hint="قابل ویرایش نیست" />
                <TextField label="با نماد" placeholder="جستجو…" leadingIcon={<BookOpen size={16} />} />
                <TextField label="خطا" value="۱۲۳" error="شماره دانشجویی باید ۸ تا ۱۲ رقم باشد." />
                <SelectField label="رشته" defaultValue="m-comp">
                  {db.majors.map((major) => (
                    <option key={major.id} value={major.id}>
                      {major.name}
                    </option>
                  ))}
                </SelectField>
                <SearchField value={search} onChange={setSearch} placeholder="جستجوی درس…" />
              </div>
              <div className="mt-4">
                <TextAreaField
                  label="توضیحات"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="متن چندخطی…"
                />
              </div>
              <div className="row-wrap gap-6 mt-4">
                <Checkbox checked={check} onChange={setCheck} label="انتخاب شده" />
                <Checkbox checked={false} onChange={() => undefined} label="انتخاب نشده" />
                <Toggle checked={toggle} onChange={setToggle} label="فعال" />
              </div>
            </SectionCard>

            <SectionCard title="تنظیمات و آکاردئون" icon={<Bell size={18} />}>
              <SettingRow title="اعلان‌های مهم" description="دریافت اعلان شروع انتخاب واحد">
                <Toggle checked onChange={() => undefined} />
              </SettingRow>
              <SettingRow title="پیشنهاد هوشمند" description="دریافت پیشنهاد برنامه">
                <Toggle checked={false} onChange={() => undefined} />
              </SettingRow>
              <div className="mt-4" />
              <Accordion title="تنظیمات پیشرفته" description="گزینه‌های بیشتر برنامه‌ریزی" defaultOpen>
                <p className="t-xs muted">محتوای آکاردئون برای نمایش حالت باز.</p>
              </Accordion>
              <Accordion title="اطلاعات نسخه" description="نسخه محلی ۱.۰">
                <p className="t-xs muted">داده‌ها در LocalStorage ذخیره می‌شوند.</p>
              </Accordion>
            </SectionCard>
          </>
        )}

        {tab === 'data' && (
          <>
            <div className="stat-grid">
              <StatCard label="واحدهای انتخاب‌شده" value="۱۵ واحد" icon={<Layers3 size={20} />} hint="از حداکثر ۲۰" />
              <StatCard label="دروس" value="۵ درس" icon={<CalendarDays size={20} />} tone="teal" />
              <StatCard label="گذرانده" value="۹۴ واحد" icon={<BadgeCheck size={20} />} tone="success" />
              <StatCard label="هشدار" value="۲ مورد" icon={<TriangleAlert size={20} />} tone="warning" />
            </div>

            <SectionCard title="نشان‌ها و برچسب‌ها" icon={<BadgeCheck size={18} />}>
              <div className="row-wrap gap-2">
                <Badge>پیش‌فرض</Badge>
                <Badge tone="primary">اصلی</Badge>
                <Badge tone="success">موفق</Badge>
                <Badge tone="warning">هشدار</Badge>
                <Badge tone="danger">خطا</Badge>
                <Badge tone="info">اطلاع</Badge>
                <Badge tone="solid">تأکیدی</Badge>
                <Badge tone="primary" size="lg">
                  بزرگ
                </Badge>
                <CodeChip code="10414" />
                <CodeChip code="10231" label="پشتیبان" />
              </div>
              <div className="row-wrap gap-2 mt-4">
                <StatusBadge status="new" label="جدید" />
                <StatusBadge status="in_progress" label="در حال بررسی" />
                <StatusBadge status="answered" label="پاسخ داده شده" />
                <StatusBadge status="closed" label="بسته شده" />
                <Badge tone="danger" icon={<TriangleAlert size={11} />}>
                  تداخل زمانی
                </Badge>
              </div>
              <div className="row-wrap gap-2 mt-4">
                <Chip active>فیلتر فعال</Chip>
                <Chip>فیلتر</Chip>
                <Chip count={12}>با شمارنده</Chip>
              </div>
            </SectionCard>

            <div className="dash-grid--even dash-grid">
              <SectionCard title="جدول داده" icon={<BookOpen size={18} />} subtitle="در موبایل به کارت تبدیل می‌شود">
                <DataTable columns={columns} rows={db.courses.slice(0, 5)} rowKey={(row) => row.id} />
              </SectionCard>
              <SectionCard title="حالت خالی، بارگذاری و پیشرفت" icon={<Sparkles size={18} />}>
                <div className="stack">
                  <ProgressBar value={72} label="پیشرفت چارت" tone="success" />
                  <ProgressBar value={45} label="ظرفیت کلاس" tone="warning" />
                  <div className="stack-sm">
                    <Skeleton width="60%" height={12} />
                    <Skeleton width="90%" height={10} />
                    <Skeleton width="75%" height={10} />
                  </div>
                  <EmptyState
                    icon={<BookOpen size={24} />}
                    title="حالت خالی"
                    description="وقتی داده‌ای وجود ندارد، این پیام نمایش داده می‌شود."
                    action={
                      <Button size="sm" variant="soft">
                        اقدام
                      </Button>
                    }
                  />
                </div>
              </SectionCard>
            </div>

            <SectionCard title="تب‌ها و کنترل بخش‌بندی" icon={<Layers3 size={18} />}>
              <Tabs
                items={[
                  { id: 'a', label: 'همه دروس', count: 12 },
                  { id: 'b', label: 'عمومی', count: 4 },
                  { id: 'c', label: 'تخصصی', count: 8 },
                ]}
                value={segment === 'a' ? 'a' : segment}
                onChange={setSegment}
              />
              <div className="mt-4 row-wrap gap-3">
                <SegmentedControl
                  items={[
                    { id: 'a', label: 'هفتگی' },
                    { id: 'b', label: 'لیستی' },
                  ]}
                  value={segment}
                  onChange={setSegment}
                />
                <div className="row gap-2">
                  <Avatar name="علی رضایی" />
                  <Avatar name="سارا محمدی" size="sm" />
                  <Avatar size="lg" />
                </div>
                <Button
                  variant="secondary"
                  onClick={() => {
                    notify('این یک اعلان موفقیت است.', 'success');
                    notify('این یک اعلان هشدار است.', 'warning');
                  }}
                >
                  نمایش اعلان
                </Button>
                <Button variant="secondary" onClick={() => setModalOpen(true)}>
                  نمایش مودال
                </Button>
              </div>
            </SectionCard>
          </>
        )}

        {tab === 'domain' && (
          <>
            <SectionCard title="شمارنده واحد و تداخل" icon={<Layers3 size={18} />}>
              <div className="review-grid">
                <UnitCounter units={15} min={12} max={20} courseCount={5} />
                <ConflictAlert
                  compact
                  conflicts={[
                    {
                      day: 0,
                      start: 480,
                      end: 540,
                      a: {
                        day: 0,
                        start: 480,
                        end: 600,
                        parity: 'all',
                        offeringId: 'a',
                        courseId: 'a',
                        courseName: 'ریاضی عمومی ۱',
                        offeringCode: '10111',
                      },
                      b: {
                        day: 0,
                        start: 540,
                        end: 660,
                        parity: 'all',
                        offeringId: 'b',
                        courseId: 'b',
                        courseName: 'ساختمان داده‌ها',
                        offeringCode: '10232',
                      },
                    },
                  ]}
                />
              </div>
            </SectionCard>

            <SectionCard title="برنامه هفتگی" icon={<CalendarDays size={18} />} subtitle="نمونه با داده واقعی سامانه">
              <WeeklyGrid entries={demoEntries} week="odd" compact />
            </SectionCard>

            <SectionCard title="اعلان‌ها و حالت‌ها" icon={<Bell size={18} />}>
              <div className="stack-sm">
                <div className="notice notice--info">
                  <Sparkles size={16} className="notice__icon" />
                  <span>اطلاع‌رسانی عمومی درباره انتخاب واحد.</span>
                </div>
                <div className="notice notice--success">
                  <BadgeCheck size={16} className="notice__icon" />
                  <span>برنامه با موفقیت ذخیره شد.</span>
                </div>
                <div className="notice notice--warning">
                  <TriangleAlert size={16} className="notice__icon" />
                  <span>پیش‌نیاز این درس گذرانده نشده است.</span>
                </div>
                <div className="notice notice--danger">
                  <TriangleAlert size={16} className="notice__icon" />
                  <span>تداخل زمانی با درس دیگر دارد.</span>
                </div>
              </div>
            </SectionCard>
          </>
        )}

        {tab === 'theme' && (
          <>
            <SectionCard title="پالت رنگ اصلی" icon={<Sparkles size={18} />} subtitle="همه رنگ‌ها از src/styles/tokens.css خوانده می‌شوند">
              <div className="color-grid">
                {[
                  ['رنگ اصلی', 'var(--color-primary)'],
                  ['هاور اصلی', 'var(--color-primary-hover)'],
                  ['ملایم اصلی', 'var(--color-primary-soft)'],
                  ['پس‌زمینه', 'var(--color-bg)'],
                  ['سطح', 'var(--color-surface)'],
                  ['خط', 'var(--color-border)'],
                  ['متن', 'var(--color-text)'],
                  ['متن کم‌رنگ', 'var(--color-text-muted)'],
                  ['موفق', 'var(--color-success)'],
                  ['هشدار', 'var(--color-warning)'],
                  ['خطا', 'var(--color-danger)'],
                ].map(([label, color]) => (
                  <div key={label} className="color-swatch">
                    <span style={{ background: color }} />
                    <span className="t-xs fw-bold">{label}</span>
                    <span className="t-xs faint" style={{ direction: 'ltr' }}>
                      {color}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="رنگ درس‌ها" icon={<Layers3 size={18} />} subtitle="۸ رنگ ثابت برای دروس">
              <div className="color-grid">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="color-swatch">
                    <span
                      style={{
                        background: `var(--course-${index + 1}-bg)`,
                        border: `2px solid var(--course-${index + 1}-bar)`,
                      }}
                    />
                    <span className="t-xs fw-bold">رنگ {toFa(index + 1)}</span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="تایپوگرافی" icon={<BookOpen size={18} />} subtitle="فونت Vazirmatn با وزن‌های ۴۰۰، ۵۰۰، ۷۰۰ و ۸۰۰">
              <div className="stack-sm">
                <p style={{ fontSize: 'var(--text-3xl)', fontWeight: 800 }}>تیتر اصلی صفحه — وزن ۸۰۰</p>
                <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>تیتر بخش — وزن ۷۰۰</p>
                <p style={{ fontSize: 'var(--text-lg)', fontWeight: 500 }}>زیرتیتر و متن متوسط — وزن ۵۰۰</p>
                <p style={{ fontSize: 'var(--text-base)', fontWeight: 400 }}>
                  متن اصلی بدنه با وزن ۴۰۰ برای خوانایی طولانی‌مدت. اعداد فارسی: ۱۲۳۴۵۶۷۸۹۰ و
                  لاتین: 0123456789.
                </p>
                <p className="t-xs muted">
                  متن کمکی و راهنما — اندازه کوچک با رنگ کم‌رنگ برای سلسله‌مراتب اطلاعات.
                </p>
              </div>
            </SectionCard>
          </>
        )}
      </main>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="نمونه مودال اختصاصی"
        subtitle="هیچ دیالوگ پیش‌فرض مرورگر استفاده نمی‌شود"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              انصراف
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                notify('عملیات انجام شد.', 'success');
              }}
            >
              تأیید
            </Button>
          </>
        }
      >
        <div className="stack">
          <p className="t-sm muted">
            همه مودال‌ها با کلید Escape بسته می‌شوند، روی موبایل به‌صورت شیت پایین صفحه نمایش داده
            می‌شوند و اسکرول صفحه را قفل می‌کنند.
          </p>
          <TextField label="ورودی نمونه" placeholder="متن…" />
        </div>
      </Modal>
    </div>
  );
}
