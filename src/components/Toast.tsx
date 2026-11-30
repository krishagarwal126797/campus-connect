import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { ToastMessage } from '../context/CampusContext';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

const TONE_STYLE = {
  success: {
    container: 'bg-white border-[#C3E4D2] text-slate-900',
    icon: CheckCircle2,
    iconColor: 'text-[#1F6E4A]',
  },
  info: {
    container: 'bg-white border-[#C9DCF0] text-slate-900',
    icon: Info,
    iconColor: 'text-[#1D4E89]',
  },
  warning: {
    container: 'bg-white border-[#F3DFAF] text-slate-900',
    icon: AlertTriangle,
    iconColor: 'text-[#9A5B06]',
  },
  error: {
    container: 'bg-white border-[#F7CECE] text-slate-900',
    icon: XCircle,
    iconColor: 'text-[#B42318]',
  },
};

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;
  const style = TONE_STYLE[toast.tone];
  const Icon = style.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-sm flex items-center gap-3 px-4 py-3 rounded-md border shadow-md ${style.container}`}
    >
      <Icon className={`w-4 h-4 shrink-0 ${style.iconColor}`} />
      <p className="text-sm font-medium leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="ml-1 p-1 text-slate-400 hover:text-slate-700 rounded transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
