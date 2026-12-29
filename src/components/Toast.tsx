import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'error'
        ? AlertCircle
        : Info;

  const borderClass =
    toast.tone === 'success'
      ? 'border-[#D4AF37]/45 text-[#F8E59A]'
      : toast.tone === 'error'
        ? 'border-red-500/45 text-red-200'
        : 'border-white/20 text-zinc-100';

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[74px] z-50 flex justify-center px-4 md:bottom-6"
    >
      <div
        className={`flex max-w-md items-center gap-2.5 rounded-2xl border bg-[#121216]/95 px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-xl transition-all ${borderClass}`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
