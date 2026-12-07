import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import { useApp } from '@/store/AppContext';

const ICONS = {
  success: CheckCircle2,
  danger: XCircle,
  warning: TriangleAlert,
  info: Info,
};

export function Toaster() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone];
        return (
          <div key={toast.id} className={`toast toast--${toast.tone}`}>
            <span className="toast__icon">
              <Icon size={18} />
            </span>
            <span className="grow">{toast.message}</span>
            <button type="button" className="toast__close" onClick={() => dismissToast(toast.id)} aria-label="بستن اعلان">
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function GlobalConfirm() {
  const { confirmState, resolveConfirm } = useApp();
  if (!confirmState) return null;
  return (
    <div className="modal-scrim" role="presentation">
      <div className="modal modal--sm" role="alertdialog" aria-modal="true">
        <header className="modal__head">
          <div>
            <h2 className="modal__title">{confirmState.title}</h2>
          </div>
        </header>
        {confirmState.message && (
          <div className="modal__body">
            <p className="t-sm muted" style={{ lineHeight: 1.9 }}>
              {confirmState.message}
            </p>
          </div>
        )}
        <footer className="modal__foot">
          <button type="button" className="btn btn--secondary" onClick={() => resolveConfirm(false)}>
            {confirmState.cancelLabel ?? 'انصراف'}
          </button>
          <button
            type="button"
            className={`btn ${confirmState.tone === 'danger' ? 'btn--danger' : 'btn--primary'}`}
            onClick={() => resolveConfirm(true)}
          >
            {confirmState.confirmLabel ?? 'تأیید'}
          </button>
        </footer>
      </div>
    </div>
  );
}
