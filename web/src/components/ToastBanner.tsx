import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types/studio';

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const TONE_STYLES: Record<ToastMessage['tone'], { box: string; icon: typeof Info }> = {
  success: {
    box: 'border-emerald-400/40 bg-emerald-950/90 text-emerald-100',
    icon: CheckCircle2,
  },
  warning: {
    box: 'border-amber-400/50 bg-amber-950/90 text-amber-100',
    icon: AlertTriangle,
  },
  error: {
    box: 'border-rose-400/50 bg-rose-950/90 text-rose-100',
    icon: XCircle,
  },
  info: {
    box: 'border-sky-400/40 bg-sky-950/90 text-sky-100',
    icon: Info,
  },
};

export function ToastBanner({ toasts, onDismiss }: ToastBannerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-md flex-col gap-2.5 px-2 sm:px-0"
    >
      {toasts.map((toast) => {
        const cfg = TONE_STYLES[toast.tone];
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md ${cfg.box}`}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold leading-snug">{toast.title}</p>
              {toast.detail ? (
                <p className="mt-0.5 text-xs opacity-90 leading-relaxed">{toast.detail}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-75 transition hover:bg-white/10 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
