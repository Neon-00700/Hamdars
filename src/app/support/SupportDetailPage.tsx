import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Info,
  Lock,
  MessageSquare,
  Paperclip,
  RefreshCcw,
  Send,
  UserRound,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  PageHeader,
  SectionCard,
  SelectField,
  StatusBadge,
  TextAreaField,
} from '@/components/ui';
import {
  ROLE_LABELS,
  TICKET_PRIORITY_LABELS,
  TICKET_PRIORITY_TONE,
  TICKET_STATUS_LABELS,
  type TicketStatus,
} from '@/lib/types';
import { formatJalaliLong, timeAgo } from '@/lib/jalali';
import { toFa } from '@/lib/toFa';

const STATUS_ACTIONS: TicketStatus[] = ['new', 'in_progress', 'awaiting_student', 'answered', 'closed'];

export function SupportDetailPage() {
  const { ticketId } = useParams();
  const { db, user, replyTicket, setTicketStatus, assignTicket, notify, confirm } = useApp();
  const navigate = useNavigate();
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);

  const ticket = db.tickets.find((item) => item.id === ticketId || item.code === ticketId);
  const isStaff = Boolean(user && user.role !== 'student');

  if (!ticket || !user) {
    return (
      <Card>
        <EmptyState
          icon={<MessageSquare size={26} />}
          title="تیکت پیدا نشد"
          description="این تیکت حذف شده است یا دسترسی به آن ندارید."
          action={
            <Link to="/support">
              <Button variant="primary">بازگشت به پشتیبانی</Button>
            </Link>
          }
        />
      </Card>
    );
  }

  if (!isStaff && ticket.userId !== user.id) {
    return (
      <Card>
        <EmptyState
          icon={<Lock size={26} />}
          title="دسترسی مجاز نیست"
          description="این تیکت متعلق به کاربر دیگری است."
          action={
            <Link to="/support">
              <Button variant="primary">بازگشت به پشتیبانی</Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const owner = db.users.find((item) => item.id === ticket.userId);
  const assignee = db.users.find((item) => item.id === ticket.assigneeId);
  const visibleMessages = isStaff ? ticket.messages : ticket.messages.filter((message) => !message.internal);

  const send = () => {
    if (body.trim().length < 2) {
      notify('متن پاسخ را وارد کنید.', 'warning');
      return;
    }
    replyTicket(ticket.id, body.trim(), internal);
    setBody('');
    notify(internal ? 'یادداشت داخلی ثبت شد.' : 'پاسخ شما ثبت شد.', 'success');
  };

  const closeTicket = async () => {
    const ok = await confirm({
      title: 'بستن تیکت',
      message: `تیکت ${ticket.code} بسته می‌شود. در صورت نیاز می‌توانید آن را بازگشایی کنید.`,
      confirmLabel: 'بستن تیکت',
      tone: 'primary',
    });
    if (ok) {
      setTicketStatus(ticket.id, 'closed');
      notify('تیکت بسته شد.', 'info');
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title={ticket.subject}
        icon={<Headphones size={24} />}
        subtitle={`کد تیکت ${toFa(ticket.code)} • ${ticket.topic}`}
        actions={
          <>
            <Button variant="ghost" leadingIcon={<ArrowRight size={16} />} onClick={() => navigate('/support')}>
              بازگشت به فهرست
            </Button>
            {isStaff && ticket.status !== 'closed' && (
              <Button variant="danger-soft" leadingIcon={<XCircle size={16} />} onClick={() => void closeTicket()}>
                بستن تیکت
              </Button>
            )}
            {isStaff && ticket.status === 'closed' && (
              <Button
                variant="secondary"
                leadingIcon={<RefreshCcw size={16} />}
                onClick={() => {
                  setTicketStatus(ticket.id, 'in_progress');
                  notify('تیکت بازگشایی شد.', 'info');
                }}
              >
                بازگشایی
              </Button>
            )}
          </>
        }
      />

      <div className="review-grid">
        <div className="stack">
          <Card>
            <div className="card__head">
              <div className="row gap-2">
                <StatusBadge status={ticket.status} label={TICKET_STATUS_LABELS[ticket.status]} />
                <Badge tone={TICKET_PRIORITY_TONE[ticket.priority]}>
                  اولویت {TICKET_PRIORITY_LABELS[ticket.priority]}
                </Badge>
                <Badge tone="neutral">{ticket.topic}</Badge>
              </div>
              <span className="t-xs muted">آخرین بروزرسانی: {timeAgo(ticket.updatedAt)}</span>
            </div>

            <div className="chat-thread scroll-fade-y">
              {visibleMessages.map((message) => {
                const mine = message.authorId === user.id;
                return (
                  <div
                    key={message.id}
                    className={`chat-bubble${mine ? ' chat-bubble--mine' : ''}${message.internal ? ' chat-bubble--internal' : ''}`}
                  >
                    <Avatar name={message.authorName} size="sm" />
                    <div className="chat-bubble__content">
                      <div className="chat-bubble__meta">
                        <span className="chat-bubble__author">{message.authorName}</span>
                        <span>• {ROLE_LABELS[message.authorRole]}</span>
                        {message.internal && (
                          <Badge tone="warning" icon={<Lock size={10} />}>
                            یادداشت داخلی
                          </Badge>
                        )}
                        <span className="muted">{timeAgo(message.createdAt)}</span>
                      </div>
                      <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{message.body}</p>
                      {message.attachments.map((file) => (
                        <span key={file.name} className="chat-bubble__attachment">
                          <Paperclip size={13} /> {file.name} — {toFa(Math.round(file.size / 1024))} کیلوبایت
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {ticket.status === 'closed' && !isStaff ? (
              <div className="notice notice--info mt-4">
                <Info size={16} className="notice__icon" />
                <span>این تیکت بسته شده است. برای پیگیری موضوع جدید، تیکت تازه ثبت کنید.</span>
              </div>
            ) : (
              <div className="chat-composer">
                <TextAreaField
                  label={internal ? 'یادداشت داخلی (فقط پشتیبان‌ها می‌بینند)' : 'پاسخ شما'}
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  placeholder={internal ? 'یادداشت برای تیم پشتیبانی…' : 'پاسخ خود را بنویسید…'}
                  rows={3}
                />
                <div className="row-between" style={{ flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  {isStaff ? (
                    <Checkbox
                      checked={internal}
                      onChange={setInternal}
                      label="ثبت به‌عنوان یادداشت داخلی"
                      description="این پیام برای دانشجو نمایش داده نمی‌شود."
                    />
                  ) : (
                    <span className="t-xs faint">پاسخ شما به‌صورت پیام جدید در تیکت ثبت می‌شود.</span>
                  )}
                  <Button variant="primary" leadingIcon={<Send size={16} />} onClick={send}>
                    ارسال پیام
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="stack">
          <SectionCard title="اطلاعات تیکت" icon={<Info size={18} />}>
            <div className="status-table">
              <div className="status-row">
                <span className="muted">ثبت‌کننده</span>
                <span className="status-row__value">{owner?.name ?? '—'}</span>
              </div>
              <div className="status-row">
                <span className="muted">شماره دانشجویی</span>
                <span className="status-row__value num">{owner?.studentNo ? toFa(owner.studentNo) : '—'}</span>
              </div>
              <div className="status-row">
                <span className="muted">ایمیل</span>
                <span className="status-row__value t-xs">{owner?.email ?? '—'}</span>
              </div>
              <div className="status-row">
                <span className="muted">تاریخ ایجاد</span>
                <span className="status-row__value t-xs">{formatJalaliLong(ticket.createdAt)}</span>
              </div>
              <div className="status-row">
                <span className="muted">مسئول پاسخ‌گویی</span>
                <span className="status-row__value">{assignee?.name ?? 'تعیین نشده'}</span>
              </div>
              <div className="status-row">
                <span className="muted">تعداد پیام‌ها</span>
                <span className="status-row__value num">{toFa(ticket.messages.length)}</span>
              </div>
            </div>
          </SectionCard>

          {isStaff && (
            <Card>
              <h2 className="card__title mb-4">
                <Headphones size={18} /> اقدامات پشتیبانی
              </h2>
              <div className="stack-sm">
                <SelectField
                  label="تغییر وضعیت تیکت"
                  value={ticket.status}
                  onChange={(event) => {
                    setTicketStatus(ticket.id, event.target.value as TicketStatus);
                    notify('وضعیت تیکت تغییر کرد.', 'success');
                  }}
                >
                  {STATUS_ACTIONS.map((item) => (
                    <option key={item} value={item}>
                      {TICKET_STATUS_LABELS[item]}
                    </option>
                  ))}
                </SelectField>
                <Button
                  variant="secondary"
                  block
                  leadingIcon={<UserRound size={15} />}
                  onClick={() => {
                    assignTicket(ticket.id, user.id);
                    notify('تیکت به شما ارجاع شد.', 'success');
                  }}
                  disabled={ticket.assigneeId === user.id}
                >
                  ارجاع به من
                </Button>
                <Button
                  variant="soft"
                  block
                  leadingIcon={<CheckCircle2 size={15} />}
                  onClick={() => {
                    setTicketStatus(ticket.id, 'answered');
                    notify('تیکت به وضعیت «پاسخ داده شده» تغییر کرد.', 'success');
                  }}
                >
                  علامت‌گذاری به‌عنوان پاسخ داده شده
                </Button>
              </div>
            </Card>
          )}

          <Card>
            <h2 className="card__title mb-4">
              <MessageSquare size={18} /> راهنما
            </h2>
            <p className="t-xs muted" style={{ lineHeight: 2 }}>
              تیکت‌ها به‌ترتیب زمان نمایش داده می‌شوند. وضعیت «منتظر پاسخ دانشجو» یعنی پشتیبان پاسخ
              داده و منتظر بازخورد شماست. یادداشت‌های داخلی فقط برای تیم پشتیبانی قابل مشاهده است.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
