import React from 'react';
import { AlertTriangle, Calendar, CheckCircle2, ArrowRight } from 'lucide-react';
import RiskBadge from './RiskBadge';

const BORDER_ACCENT = {
  'high risk': 'border-l-[#DC2626]',
  'moderate risk': 'border-l-[#F59E0B]',
  'low risk': 'border-l-[#16A34A]',
};

/**
 * Reusable card for displaying an early warning alert record.
 */
export default function AlertCard({ alert, onViewChild, onMarkReviewed }) {
  const normalizedRisk = (alert.riskCategory || '').toLowerCase();
  const leftBorder = BORDER_ACCENT[normalizedRisk] || 'border-l-slate-300';
  const isReviewed = alert.status === 'Reviewed';

  return (
    <div
      className={`rounded-lg border border-slate-200 border-l-4 ${leftBorder} bg-white p-4 shadow-sm`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle
            className={`h-4 w-4 ${
              normalizedRisk === 'high risk'
                ? 'text-[#DC2626]'
                : normalizedRisk === 'moderate risk'
                  ? 'text-[#F59E0B]'
                  : 'text-[#16A34A]'
            }`}
          />
          <span className="text-sm font-semibold text-slate-900">
            {alert.childName}
          </span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">
            {alert.childId}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <RiskBadge status={alert.riskCategory} />
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
              isReviewed
                ? 'bg-green-50 text-[#16A34A]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isReviewed && <CheckCircle2 className="h-3 w-3" />}
            {alert.status}
          </span>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-600">{alert.reason}</p>

      {alert.recommendedAction && (
        <p className="mt-1.5 text-xs font-medium text-[#1E3A8A]">
          Recommended Action: <span className="font-normal text-slate-700">{alert.recommendedAction}</span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          {alert.alertDate}
        </span>

        <div className="flex items-center gap-2">
          {onMarkReviewed && !isReviewed && (
            <button
              type="button"
              onClick={() => onMarkReviewed(alert.id)}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Mark Reviewed
            </button>
          )}
          {onViewChild && (
            <button
              type="button"
              onClick={() => onViewChild(alert.childId)}
              className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1E3A8A]"
            >
              View Child
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
