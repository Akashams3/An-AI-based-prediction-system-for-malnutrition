import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  ClipboardCheck,
  MapPin,
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import {
  getCoordinatorNotifications,
  markNotificationReported,
  updateCoordinatorNotificationStatus,
} from '../../services/parentService';

export default function ParentNotificationsPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [reportingCode, setReportingCode] = useState(null);
  const [reportForm, setReportForm] = useState({
    reported_assessment_code: '',
    coordinator_reply: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadHub = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCoordinatorNotifications();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, []);

  const openReportForm = (notif) => {
    setReportingCode(notif.id);
    setReportForm({
      reported_assessment_code: data?.assessments?.[0]?.id || '',
      coordinator_reply: 'Assessment completed and reported.',
    });
  };

  const handleMarkReported = async (e, code) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const updated = await markNotificationReported(code, reportForm);
      setData((prev) => ({
        ...prev,
        notifications: (prev.notifications || []).map((n) =>
          n.id === code ? updated : n
        ),
        counts: {
          ...prev.counts,
          pendingNotifications: Math.max(
            0,
            (prev.counts?.pendingNotifications || 1) - 1
          ),
        },
      }));
      setReportingCode(null);
      setSuccessMsg(`Directive ${code} marked as Reported.`);
    } catch (err) {
      setError(err.message || 'Failed to submit report confirmation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNotifStatus = async (notifCode, newStatus) => {
    setError('');
    try {
      const updated = await updateCoordinatorNotificationStatus(notifCode, newStatus);
      setData((prev) => ({
        ...prev,
        notifications: (prev.notifications || []).map((n) =>
          n.id === notifCode ? updated : n
        ),
      }));
      setSuccessMsg(`Notification ${notifCode} marked as ${newStatus}.`);
    } catch (err) {
      setError(err.message || 'Failed to update notification status.');
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading Admin notifications..." />;
  }

  const notifications = data?.notifications || [];
  const assessments = data?.assessments || [];
  const counts = data?.counts || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Admin Notifications
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Directives sent by Admin
            {user?.districtName && user?.stateName
              ? ` for ${user.districtName}, ${user.stateName}.`
              : '.'}
          </p>
        </div>

        <Link
          to="/parent/assessment"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <ClipboardCheck className="h-4 w-4" />
          New Group Assessment
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Received Directives ({notifications.length})
              </h3>
              <p className="text-xs text-slate-500">
                Complete the requested assessment and mark as Received, Evaluated, or Reported.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
            <Clock className="h-3.5 w-3.5" />
            {counts.pendingNotifications || 0} Pending
          </span>
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            No notifications from Admin yet.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 ${
                  n.status === 'Pending'
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#0F2A56]">
                        {n.id}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {n.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          n.priority === 'Urgent'
                            ? 'bg-red-100 text-red-700'
                            : n.priority === 'High'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {n.priority}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          n.status === 'Reported' || n.status === 'Evaluated'
                            ? 'bg-emerald-100 text-emerald-700'
                            : n.status === 'Received'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {n.status === 'Reported' || n.status === 'Evaluated' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {n.status}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3" />
                      {n.isGlobal
                        ? 'All Coordinators'
                        : `${n.targetDistrict}, ${n.targetState}`}
                      {' • '}
                      {n.createdAt ? n.createdAt.slice(0, 10) : ''}
                    </p>
                  </div>

                  {n.status !== 'Evaluated' && n.status !== 'Reported' && reportingCode !== n.id && (
                    <div className="flex flex-wrap gap-2">
                      {n.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => handleNotifStatus(n.id, 'Received')}
                          className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
                        >
                          Mark as Received
                        </button>
                      )}
                      {n.status === 'Received' && (
                        <button
                          type="button"
                          onClick={() => handleNotifStatus(n.id, 'Evaluated')}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Mark as Evaluated
                        </button>
                      )}
                      <Link
                        to="/parent/assessment"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Run Assessment
                      </Link>
                      <button
                        type="button"
                        onClick={() => openReportForm(n)}
                        className="rounded-lg bg-[#0F2A56] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Mark as Reported
                      </button>
                    </div>
                  )}
                </div>

                <p className="mt-2.5 rounded-lg bg-white p-3 text-sm text-slate-800 ring-1 ring-slate-200/70">
                  {n.message}
                </p>

                {reportingCode === n.id && (
                  <form
                    onSubmit={(e) => handleMarkReported(e, n.id)}
                    className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Link Submitted Assessment (optional)
                        </label>
                        <select
                          value={reportForm.reported_assessment_code}
                          onChange={(e) =>
                            setReportForm((p) => ({
                              ...p,
                              reported_assessment_code: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500"
                        >
                          <option value="">None selected</option>
                          {assessments.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.id} — {a.groupName} ({a.riskStatus})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Reply Note to Admin
                        </label>
                        <input
                          type="text"
                          value={reportForm.coordinator_reply}
                          onChange={(e) =>
                            setReportForm((p) => ({
                              ...p,
                              coordinator_reply: e.target.value,
                            }))
                          }
                          placeholder="Assessment completed and reported."
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReportingCode(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                      >
                        {submitting ? 'Submitting...' : 'Confirm Reported'}
                      </button>
                    </div>
                  </form>
                )}

                {n.status === 'Reported' && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200">
                    <div>
                      <span className="font-semibold">Reported</span>
                      {n.reportedAt ? ` on ${n.reportedAt.slice(0, 10)}` : ''}
                      {n.coordinatorReply ? ` — ${n.coordinatorReply}` : ''}
                    </div>
                    {n.reportedAssessmentCode && (
                      <Link
                        to={`/parent/children/${n.reportedAssessmentCode}`}
                        className="font-semibold text-[#0F2A56] underline"
                      >
                        Report {n.reportedAssessmentCode}
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
