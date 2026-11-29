import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  tone: 'info' | 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const icon =
    toast.tone === 'error' ? (
      <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
    ) : toast.tone === 'success' ? (
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
    ) : (
      <Info className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
    );

  const borderTone =
    toast.tone === 'error'
      ? 'border-rose-500/35'
      : toast.tone === 'success'
        ? 'border-emerald-500/35'
        : 'border-white/15';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-20 right-5 z-[60] flex max-w-md items-start gap-3 rounded-xl border ${borderTone} bg-[#111113]/95 px-4 py-3 text-sm text-[#F5F5F7] shadow-2xl`}
    >
      <span className="mt-0.5">{icon}</span>
      <span className="leading-snug break-words">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 rounded-md p-1 text-[#8A8A93] transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
