import React from 'react';

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-[#EFF5FA] text-[#1D4E89] border-[#C9DCF0]',
  success: 'bg-[#ECF7F1] text-[#1F6E4A] border-[#C3E4D2]',
  warning: 'bg-[#FEF8EC] text-[#9A5B06] border-[#F3DFAF]',
  danger: 'bg-[#FEF2F2] text-[#B42318] border-[#F7CECE]',
};

interface StatusTagProps {
  label: string;
  tone?: StatusTone;
}

/**
 * Understated institutional status indicator (crisp 4px radius, 1px hairline border,
 * muted semantic ink—never loud capsule pills).
 */
export function StatusTag({ label, tone = 'neutral' }: StatusTagProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

export function getComplaintStatusTone(status: string): StatusTone {
  switch (status) {
    case 'Submitted':
      return 'warning';
    case 'In Review':
      return 'info';
    case 'In Progress':
      return 'info';
    case 'Resolved':
      return 'success';
    case 'Closed':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export function getLostFoundTone(status: string, type?: string): StatusTone {
  if (status === 'Resolved') return 'success';
  if (status === 'Claimed') return 'warning';
  if (type === 'Lost') return 'danger';
  if (type === 'Found') return 'info';
  return 'neutral';
}
