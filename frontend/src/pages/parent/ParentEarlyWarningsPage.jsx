import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Eye, X, CheckCircle2, Clock } from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';
import {
  getCoordinatorNotifications,
  updateCoordinatorAlertStatus,
} from '../../services/parentService';

export default function ParentEarlyWarningsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewingAlert, setViewingAlert] = useState(null);

  const loadAlerts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCoordinatorNotifications();
      setAlerts(res.alerts || []);
    } catch (err) {
      setError(err.message || 'Unable to load early warning alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleStatusUpdate = async (alertCode, newStatus) => {
    setError('');
    try {
      const updated = await updateCoordinatorAlertStatus(alertCode, newStatus);
      setAlerts((prev) => prev.map((a) => (a.id === alertCode ? updated : a)));
      if (viewingAlert?.id === alertCode) {
        setViewingAlert(updated);
      }
    } catch (err) {
      setError(err.message || 'Failed to update alert status.');
    }
  };

  const filteredAlerts = useMemo(() => {
    if (statusFilter === 'All') return alerts;
    return alerts.filter((a) => (a.coordinatorStatus || 'Pending') === statusFilter);
  }, [alerts, statusFilter]);

  if (loading) return <LoadingSpinner message="Loading early warning alerts..." />;
  if (error) return <ErrorMessage title="Early Warning Error" message={error} onRetry={loadAlerts} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Early Warning Detection
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Regional alerts issued for your assigned district — mark each alert as Received and Evaluated after offline follow-up.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', 'Pending', 'Received', 'Evaluated'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                statusFilter === tab
                  ? 'bg-[#DC2626] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <AlertTriangle className="mx-auto h-9 w-9 text-amber-500" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No early warning alerts match this filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredAlerts.map((a) => {
            const cStatus = a.coordinatorStatus || 'Pending';
            return (
              <div
                key={a.id}
                className="rounded-2xl border border-slate-200 border-l-4 border-l-[#DC2626] bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#2563EB]">
                        {a.id}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {a.groupName}
                      </span>
                      {a.groupAssessmentId && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {a.groupAssessmentId}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {a.stateName} • {a.alertDate}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge status={a.riskCategory} />
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        cStatus === 'Evaluated'
                          ? 'bg-emerald-100 text-emerald-700'
                          : cStatus === 'Received'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {cStatus === 'Evaluated' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {cStatus}
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-700">{a.reason}</p>
                {a.recommendedAction && (
                  <p className="text-xs font-medium text-[#0F2A56]">
                    Recommended Action:{' '}
                    <span className="font-normal text-slate-700">{a.recommendedAction}</span>
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setViewingAlert(a)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>

                  <div className="flex flex-wrap gap-2">
                    {cStatus === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(a.id, 'Received')}
                        className="rounded-lg bg-[#0F2A56] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Mark as Received
                      </button>
                    )}
                    {cStatus === 'Received' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(a.id, 'Evaluated')}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Mark as Evaluated
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewingAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Alert Details — {viewingAlert.id}
                </h3>
                <p className="text-xs text-slate-500">
                  {viewingAlert.groupName} ({viewingAlert.groupAssessmentId}) • {viewingAlert.alertDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingAlert(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <RiskBadge status={viewingAlert.riskCategory} />
                <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                  Coordinator Status: {viewingAlert.coordinatorStatus || 'Pending'}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <p className="font-semibold text-slate-900">Reason</p>
                <p className="text-slate-700">{viewingAlert.reason}</p>
              </div>

              {viewingAlert.recommendedAction && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-1">
                  <p className="font-semibold text-[#0F2A56]">Recommended Action</p>
                  <p className="text-slate-700">{viewingAlert.recommendedAction}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                {viewingAlert.groupAssessmentId && (
                  <Link
                    to={`/parent/children/${viewingAlert.groupAssessmentId}`}
                    className="rounded-lg bg-[#0F2A56] px-4 py-2 font-semibold text-white hover:bg-slate-800"
                  >
                    Open Full Report
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setViewingAlert(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
