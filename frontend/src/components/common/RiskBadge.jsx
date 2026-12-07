import React from 'react';

const RISK_STYLES = {
  'low risk': {
    badge: 'bg-green-50 text-[#16A34A] border-green-200',
    dot: 'bg-[#16A34A]',
    label: 'Low Risk',
  },
  low: {
    badge: 'bg-green-50 text-[#16A34A] border-green-200',
    dot: 'bg-[#16A34A]',
    label: 'Low Risk',
  },
  'moderate risk': {
    badge: 'bg-amber-50 text-[#F59E0B] border-amber-200',
    dot: 'bg-[#F59E0B]',
    label: 'Moderate Risk',
  },
  moderate: {
    badge: 'bg-amber-50 text-[#F59E0B] border-amber-200',
    dot: 'bg-[#F59E0B]',
    label: 'Moderate Risk',
  },
  'high risk': {
    badge: 'bg-red-50 text-[#DC2626] border-red-200',
    dot: 'bg-[#DC2626]',
    label: 'High Risk',
  },
  high: {
    badge: 'bg-red-50 text-[#DC2626] border-red-200',
    dot: 'bg-[#DC2626]',
    label: 'High Risk',
  },
};

/**
 * Displays a standardized healthcare risk status badge (Low, Moderate, High).
 */
export default function RiskBadge({ status, size = 'sm' }) {
  const normalized = (status || '').toString().trim().toLowerCase();
  const config = RISK_STYLES[normalized] || {
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
    label: status || 'Pending',
  };

  const sizeClass =
    size === 'lg'
      ? 'px-3 py-1.5 text-sm font-semibold'
      : 'px-2.5 py-1 text-xs font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${config.badge} ${sizeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
