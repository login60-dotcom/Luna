import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';

export function ToastHost() {
  const { toasts, dismissToast } = useLuna();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed left-4 right-4 z-50 flex flex-col items-center gap-2 pointer-events-none lg:left-auto lg:right-6 lg:bottom-6 lg:items-end"
      style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }}
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'error'
            ? AlertCircle
            : toast.tone === 'info'
              ? Info
              : CheckCircle2;
        const iconColor =
          toast.tone === 'error'
            ? 'text-luna-period'
            : toast.tone === 'info'
              ? 'text-luna-secondary'
              : 'text-luna-accent';

        return (
          <div
            key={toast.id}
            role="status"
            className="luna-card luna-fade-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-sm text-luna-text"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text transition-colors"
              aria-label="Закрыть уведомление"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
