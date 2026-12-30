import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const TONE_STYLES: Record<
  ToastMessage['tone'],
  { wrapper: string; icon: typeof CheckCircle2 }
> = {
  success: {
    wrapper: 'bg-[#1A1A1A] text-white border-[#1A1A1A]',
    icon: CheckCircle2,
  },
  info: {
    wrapper: 'bg-white text-[#1A1A1A] border-[#ECEAE4]',
    icon: Info,
  },
  warning: {
    wrapper: 'bg-[#E05A47] text-white border-[#E05A47]',
    icon: AlertCircle,
  },
  error: {
    wrapper: 'bg-[#9E2A2B] text-white border-[#9E2A2B]',
    icon: AlertCircle,
  },
};

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-0 right-0 top-4 z-[80] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((toast) => {
        const config = TONE_STYLES[toast.tone];
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-in pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-full border px-4 py-2.5 shadow-xl shadow-black/10 ${config.wrapper}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <p className="min-w-0 flex-1 text-xs font-medium leading-snug sm:text-sm">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-75 transition hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
