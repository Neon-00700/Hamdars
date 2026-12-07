import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Ticket as TicketIcon,
  Timer,
  TriangleAlert,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  Button,
  Card,
  Chip,
  DataTable,
  EmptyState,
  Modal,
  PageHeader,
  SearchField,
  SectionCard,
  SegmentedControl,
  SelectField,
  StatCard,
  StatusBadge,
  TextAreaField,
  TextField,
} from '@/components/ui';
import type { Column } from '@/components/ui';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_PRIORITY_TONE,
  TICKET_STATUS_LABELS,
  TICKET_TOPICS,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from '@/lib/types';
import { timeAgo, formatJalaliLong } from '@/lib/jalali';
import { toFa } from '@/lib/toFa';

const STATUS_ORDER: TicketStatus[] = ['new', 'in_progress', 'awaiting_student', 'answered', 'closed'];
const PAGE_SIZE = 6;

export function SupportPage() {
  const { db, user, createTicket, notify } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TicketStatus | 'all'>('all');
  const [priority, setPriority] = useState<TicketPriority | 'all'>('all');
  const [topic, setTopic] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    topic: TICKET_TOPICS[5] as string,
    priority: 'medium' as TicketPriority,
    body: '',
  });
  const [attachment, setAttachment] = useState<{ name: string; size: number; type: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isStaff = Boolean(user && user.role !== 'student');

  const tickets = useMemo(
    () => (isStaff ? db.tickets : db.tickets.filter((ticket) => ticket.userId === user?.id)),
    [db.tickets, isStaff, user?.id],
  );

  const stats = {
    total: tickets.length,
    new: tickets.filter((ticket) => ticket.status === 'new').length,
    progress: tickets.filter((ticket) => ticket.status === 'in_progress').length,
    answered: tickets.filter((ticket) => ticket.status === 'answered').length,
    waiting: tickets.filter((ticket) => ticket.status === 'awaiting_student').length,
    closed: tickets.filter((ticket) => ticket.status === 'closed').length,
  };

  const filtered = useMemo(() => {
    return tickets
      .filter((ticket) => {
        if (status !== 'all' && ticket.status !== status) return false;
        if (priority !== 'all' && ticket.priority !== priority) return false;
        if (topic !== 'all' && ticket.topic !== topic) return false;
        if (!search.trim()) return true;
        const owner = db.users.find((item) => item.id === ticket.userId);
        const haystack = [ticket.subject, ticket.code, ticket.topic, owner?.name ?? ''].join(' ').toLowerCase();
        return haystack.includes(search.trim().toLowerCase());
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [tickets, status, priority, topic, search, db.users]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);

  const submitTicket = () => {
    const next: Record<string, string> = {};
    if (form.subject.trim().length < 5) next.subject = 'عنوان درخواست را کامل‌تر وارد کنید (حداقل ۵ کاراکتر).';
    if (form.body.trim().length < 10) next.body = 'توضیحات باید حداقل ۱۰ کاراکتر باشد.';
    setErrors(next);
    if (Object.keys(next).length) return;
    const ticket = createTicket({
      subject: form.subject.trim(),
      topic: form.topic,
      priority: form.priority,
      body: form.body.trim(),
      attachments: attachment ? [attachment] : [],
    });
    if (ticket) {
      notify(`تیکت ${ticket.code} ثبت شد. پاسخ پشتیبانی در همین بخش نمایش داده می‌شود.`, 'success');
      setNewOpen(false);
      setForm({ subject: '', topic: TICKET_TOPICS[5], priority: 'medium', body: '' });
      setAttachment(null);
    }
  };

  const columns: Column<Ticket>[] = [
    {
      key: 'code',
      header: 'کد تیکت',
      width: '96px',
      render: (ticket) => <span className="num fw-bold">{toFa(ticket.code)}</span>,
    },
    {
      key: 'subject',
      header: 'عنوان درخواست',
      render: (ticket) => (
        <div className="course-name-cell">
          <span className="course-name-cell__title">{ticket.subject}</span>
          <span className="course-name-cell__meta">{ticket.topic}</span>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'کاربر',
      hideOnMobile: false,
      render: (ticket) => {
        const owner = db.users.find((item) => item.id === ticket.userId);
        return (
          <div className="course-name-cell">
            <span className="t-xs">{owner?.name ?? '—'}</span>
            <span className="course-name-cell__meta">{owner?.studentNo ? toFa(owner.studentNo) : ''}</span>
          </div>
        );
      },
    },
    {
      key: 'priority',
      header: 'اولویت',
      width: '96px',
      render: (ticket) => (
        <Badge tone={TICKET_PRIORITY_TONE[ticket.priority]} icon={<ArrowUpDown size={11} />}>
          {TICKET_PRIORITY_LABELS[ticket.priority]}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: '140px',
      render: (ticket) => <StatusBadge status={ticket.status} label={TICKET_STATUS_LABELS[ticket.status]} />,
    },
    {
      key: 'updated',
      header: 'آخرین بروزرسانی',
      width: '140px',
      render: (ticket) => (
        <span className="t-xs muted" aria-label={formatJalaliLong(ticket.updatedAt)}>
          {timeAgo(ticket.updatedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      width: '88px',
      align: 'end',
      render: (ticket) => (
        <Button size="sm" variant="secondary" onClick={() => navigate(`/support/${ticket.id}`)}>
          مشاهده
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title={isStaff ? 'پشتیبانی و درخواست‌ها (تیکت‌ها)' : 'پشتیبانی و درخواست‌ها'}
        icon={<Headphones size={26} />}
        subtitle={
          isStaff
            ? 'مدیریت، پاسخ‌گویی و پیگیری درخواست‌های کاربران'
            : 'مدیریت و پیگیری تیکت‌های شما'
        }
        actions={
          <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={() => setNewOpen(true)}>
            ثبت تیکت جدید
          </Button>
        }
      />

      <div className="stat-grid stat-grid--5">
        <StatCard label="مجموع تیکت‌ها" value={toFa(stats.total)} icon={<TicketIcon size={20} />} tone="primary" />
        <StatCard label="جدید" value={toFa(stats.new)} icon={<MessageSquare size={20} />} tone="danger" />
        <StatCard label="در حال بررسی" value={toFa(stats.progress)} icon={<Timer size={20} />} tone="warning" />
        <StatCard label="منتظر پاسخ دانشجو" value={toFa(stats.waiting)} icon={<Clock size={20} />} tone="teal" />
        <StatCard label="پاسخ داده شده" value={toFa(stats.answered)} icon={<Headphones size={20} />} tone="success" />
      </div>

      <Card>
        <div className="toolbar-row">
          <SearchField value={search} onChange={setSearch} placeholder="جستجو در عنوان، کد تیکت یا کاربر…" />
          <SelectField label="وضعیت" value={status} onChange={(event) => setStatus(event.target.value as TicketStatus | 'all')} wrapClassName="hide-mobile">
            <option value="all">همه وضعیت‌ها</option>
            {STATUS_ORDER.map((item) => (
              <option key={item} value={item}>
                {TICKET_STATUS_LABELS[item]}
              </option>
            ))}
          </SelectField>
          <SelectField label="اولویت" value={priority} onChange={(event) => setPriority(event.target.value as TicketPriority | 'all')} wrapClassName="hide-mobile">
            <option value="all">همه اولویت‌ها</option>
            {(['high', 'medium', 'low'] as TicketPriority[]).map((item) => (
              <option key={item} value={item}>
                {TICKET_PRIORITY_LABELS[item]}
              </option>
            ))}
          </SelectField>
          <SelectField label="موضوع" value={topic} onChange={(event) => setTopic(event.target.value)} wrapClassName="hide-mobile">
            <option value="all">همه موضوع‌ها</option>
            {TICKET_TOPICS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="row-wrap gap-1 mt-4">
          <Chip active={status === 'all'} onClick={() => setStatus('all')} count={tickets.length}>
            همه
          </Chip>
          {STATUS_ORDER.map((item) => (
            <Chip
              key={item}
              active={status === item}
              onClick={() => setStatus(item)}
              count={tickets.filter((ticket) => ticket.status === item).length}
            >
              {TICKET_STATUS_LABELS[item]}
            </Chip>
          ))}
        </div>
      </Card>

      <SectionCard
        title="فهرست تیکت‌ها"
        icon={<TicketIcon size={18} />}
        subtitle={`${toFa(filtered.length)} تیکت مطابق فیلترها`}
      >
        {pageRows.length ? (
          <>
            <DataTable columns={columns} rows={pageRows} rowKey={(ticket) => ticket.id} onRowClick={(ticket) => navigate(`/support/${ticket.id}`)} />
            <div className="row-between mt-4">
              <span className="t-xs muted">
                نمایش {toFa(currentPage * PAGE_SIZE + 1)} تا {toFa(Math.min(filtered.length, (currentPage + 1) * PAGE_SIZE))} از{' '}
                {toFa(filtered.length)} تیکت
              </span>
              <div className="row gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPage(Math.max(0, currentPage - 1))}
                  disabled={currentPage === 0}
                  iconOnly
                  aria-label="صفحه قبل"
                >
                  <ChevronRight size={16} />
                </Button>
                {Array.from({ length: pageCount }).slice(0, 6).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`chip${currentPage === index ? ' is-active' : ''}`}
                    style={{ minWidth: 36, justifyContent: 'center' }}
                    onClick={() => setPage(index)}
                  >
                    {toFa(index + 1)}
                  </button>
                ))}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))}
                  disabled={currentPage >= pageCount - 1}
                  iconOnly
                  aria-label="صفحه بعد"
                >
                  <ChevronLeft size={16} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            icon={<Search size={26} />}
            title="تیکتی یافت نشد"
            description={
              isStaff
                ? 'با فیلترهای فعلی تیکتی وجود ندارد. فیلترها را تغییر دهید.'
                : 'هنوز تیکتی ثبت نکرده‌اید. برای دریافت راهنمایی، تیکت جدید ثبت کنید.'
            }
            action={
              <Button variant="primary" leadingIcon={<Plus size={15} />} onClick={() => setNewOpen(true)}>
                ثبت تیکت جدید
              </Button>
            }
          />
        )}
      </SectionCard>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="ثبت تیکت جدید"
        subtitle="درخواست شما در صف بررسی پشتیبانی قرار می‌گیرد"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewOpen(false)}>
              انصراف
            </Button>
            <Button variant="primary" onClick={submitTicket}>
              ارسال تیکت
            </Button>
          </>
        }
      >
        <div className="stack">
          <TextField
            label="عنوان درخواست"
            value={form.subject}
            onChange={(event) => setForm((prev) => ({ ...prev, subject: event.target.value }))}
            error={errors.subject}
            placeholder="مثال: خطا در انتخاب واحد"
            required
          />
          <div className="form-grid">
            <SelectField
              label="موضوع"
              value={form.topic}
              onChange={(event) => setForm((prev) => ({ ...prev, topic: event.target.value }))}
            >
              {TICKET_TOPICS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </SelectField>
            <div className="field">
              <span className="field__label">اولویت</span>
              <SegmentedControl
                items={[
                  { id: 'low', label: 'پایین' },
                  { id: 'medium', label: 'متوسط' },
                  { id: 'high', label: 'بالا' },
                ]}
                value={form.priority}
                onChange={(value) => setForm((prev) => ({ ...prev, priority: value as TicketPriority }))}
              />
            </div>
          </div>
          <TextAreaField
            label="توضیحات"
            value={form.body}
            onChange={(event) => setForm((prev) => ({ ...prev, body: event.target.value }))}
            error={errors.body}
            placeholder="مشکل یا درخواست خود را با جزئیات توضیح دهید…"
            required
          />
          <div className="field">
            <span className="field__label">فایل یا تصویر (اختیاری)</span>
            <label className="row gap-2" style={{ cursor: 'pointer' }}>
              <input
                type="file"
                className="sr-only"
                accept="image/*,.pdf,.txt"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    setAttachment({ name: file.name, size: file.size, type: file.type });
                  }
                  event.target.value = '';
                }}
              />
              <span className="btn btn--secondary btn--sm">
                <Paperclip size={14} /> انتخاب فایل
              </span>
              {attachment ? (
                <span className="t-xs muted">
                  {attachment.name} — {toFa(Math.round(attachment.size / 1024))} کیلوبایت
                </span>
              ) : (
                <span className="t-xs faint">فایلی انتخاب نشده است</span>
              )}
            </label>
          </div>
          <div className="notice notice--info">
            <TriangleAlert size={16} className="notice__icon" />
            <span>
              پاسخ‌گویی در ساعات کاری انجام می‌شود. وضعیت تیکت را از همین صفحه پیگیری کنید.
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
