import React from 'react';

const COLOR_MAP = {
  blue: {
    iconBg: 'bg-blue-50 text-[#2563EB]',
    accent: 'border-t-[#2563EB]',
  },
  navy: {
    iconBg: 'bg-indigo-50 text-[#1E3A8A]',
    accent: 'border-t-[#1E3A8A]',
  },
  green: {
    iconBg: 'bg-green-50 text-[#16A34A]',
    accent: 'border-t-[#16A34A]',
  },
  orange: {
    iconBg: 'bg-amber-50 text-[#F59E0B]',
    accent: 'border-t-[#F59E0B]',
  },
  red: {
    iconBg: 'bg-red-50 text-[#DC2626]',
    accent: 'border-t-[#DC2626]',
  },
};

/**
 * Reusable KPI statistic card for dashboard and report summaries.
 */
export default function DashboardCard({
  title,
  value,
  subtitle,
  trend,
  icon: Icon,
  color = 'blue',
}) {
  const theme = COLOR_MAP[color] || COLOR_MAP.blue;

  return (
    <div
      className={`rounded-xl border border-slate-200 border-t-4 ${theme.accent} bg-white p-5 shadow-sm transition-shadow hover:shadow-md`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
        </div>
        {Icon && (
          <div className={`rounded-lg p-2.5 ${theme.iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2.5 text-xs">
          {subtitle && <span className="text-slate-500">{subtitle}</span>}
          {trend && <span className="font-medium text-slate-700">{trend}</span>}
        </div>
      )}
    </div>
  );
}
