import { X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastContainer({ toast, onDismiss }: ToastContainerProps) {
  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'bg-red-600 text-white'
      : toast.tone === 'warning'
        ? 'bg-amber-600 text-white'
        : toast.tone === 'success'
          ? 'bg-emerald-900 text-white'
          : 'bg-slate-900 text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-toast-in fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-3 max-w-sm ${toneClass}`}
    >
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="opacity-70 hover:opacity-100 cursor-pointer shrink-0 transition-opacity"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
