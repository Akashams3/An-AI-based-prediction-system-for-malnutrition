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
export default function AlertCard({
  alert,
  onViewChild,
  onMarkReviewed,
  onMarkResolved,
  onMarkReceived,
  onMarkEvaluated,
}) {
  const normalizedRisk = (alert.riskCategory || '').toLowerCase();
  const leftBorder = BORDER_ACCENT[normalizedRisk] || 'border-l-slate-300';
  const coordStatus = alert.coordinatorStatus || 'Pending';
  const isReceived = coordStatus === 'Received';
  const isEvaluated = coordStatus === 'Evaluated';
  const isReviewed = alert.status === 'Reviewed';
  const isResolved = alert.status === 'Resolved';
  const isPending = !isReviewed && !isResolved && coordStatus === 'Pending';

  return (
    <div
      className={`rounded-lg border border-slate-200 border-l-4 ${leftBorder} bg-white p-4 shadow-sm`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <AlertTriangle
            className={`h-4 w-4 shrink-0 ${
              normalizedRisk === 'high risk'
                ? 'text-[#DC2626]'
                : normalizedRisk === 'moderate risk'
                  ? 'text-[#F59E0B]'
                  : 'text-[#16A34A]'
            }`}
          />
          <span className="text-sm font-semibold text-slate-900">
            {alert.childName || alert.groupName}
          </span>
          {(alert.childId || alert.groupAssessmentId) && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">
              {alert.childId || alert.groupAssessmentId}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge status={alert.riskCategory} />
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
              isEvaluated || isResolved
                ? 'bg-emerald-50 text-emerald-700'
                : isReceived || isReviewed
                  ? 'bg-blue-50 text-[#2563EB]'
                  : 'bg-amber-50 text-amber-800'
            }`}
          >
            {(isReceived || isEvaluated || isReviewed || isResolved) && (
              <CheckCircle2 className="h-3 w-3" />
            )}
            Coordinator: {coordStatus}
          </span>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-600">{alert.reason}</p>

      {alert.recommendedAction && (
        <p className="mt-1.5 text-xs font-medium text-[#1E3A8A]">
          Recommended Action:{' '}
          <span className="font-normal text-slate-700">{alert.recommendedAction}</span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <Calendar className="h-3.5 w-3.5" />
          {alert.alertDate}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {onMarkReceived && coordStatus === 'Pending' && (
            <button
              type="button"
              onClick={() => onMarkReceived(alert.id)}
              className="whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-100"
            >
              Mark as Received
            </button>
          )}
          {onMarkEvaluated && coordStatus === 'Received' && (
            <button
              type="button"
              onClick={() => onMarkEvaluated(alert.id)}
              className="whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Mark as Evaluated
            </button>
          )}
          {onMarkReviewed && isPending && (
            <button
              type="button"
              onClick={() => onMarkReviewed(alert.id)}
              className="whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-100"
            >
              Mark Reviewed
            </button>
          )}
          {onMarkResolved && !isResolved && (
            <button
              type="button"
              onClick={() => onMarkResolved(alert.id)}
              className="whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Mark Resolved
            </button>
          )}
          {onViewChild && (
            <button
              type="button"
              onClick={() => onViewChild(alert.childId || alert.groupAssessmentId)}
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#2563EB] hover:text-[#1E3A8A]"
            >
              View Report
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
