import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, ClipboardCheck, Phone, Mail, MapPin, Eye, X } from 'lucide-react';
import {
  getCoordinatorReferrals,
  updateCoordinatorReferralStatus,
} from '../../services/parentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

export default function ParentSpecialistCarePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewingRef, setViewingRef] = useState(null);

  const loadReferrals = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCoordinatorReferrals();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load specialist care data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReferrals();
  }, []);

  const handleStatusUpdate = async (code, newStatus) => {
    try {
      const updated = await updateCoordinatorReferralStatus(code, newStatus);
      setData((prev) => ({
        ...prev,
        referrals: (prev.referrals || []).map((r) => (r.id === code ? updated : r)),
      }));
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    }
  };

  if (loading) return <LoadingSpinner message="Loading specialist referrals..." />;
  if (error) return <ErrorMessage title="Error" message={error} onRetry={loadReferrals} />;

  const referrals = data?.referrals || [];
  const specialists = data?.specialists || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Specialist Care &amp; NRC Referrals
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            District Nutrition Rehabilitation Centers and regional referrals.
          </p>
        </div>

        <Link
          to="/parent/assessment"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A56] px-4 py-2.5 text-xs font-semibold text-white"
        >
          <ClipboardCheck className="h-4 w-4" />
          Run Group Prediction
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Stethoscope className="h-5 w-5 text-sky-800" />
          <h3 className="text-base font-bold text-slate-900">
            Group &amp; Regional Referrals ({referrals.length})
          </h3>
        </div>

        {referrals.length === 0 ? (
          <p className="text-xs text-slate-500">No specialist referrals issued yet.</p>
        ) : (
          <div className="space-y-3">
            {referrals.map((ref) => (
              <div key={ref.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-900">
                  <span>{ref.groupName} ({ref.groupAssessmentId})</span>
                  <div className="flex items-center gap-2">
                    <span>{ref.priority}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        ref.coordinatorStatus === 'Evaluated'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ref.coordinatorStatus === 'Received'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ref.coordinatorStatus || 'Pending'}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-slate-700">{ref.reason}</p>
                {ref.specialist && (
                  <p className="mt-1 text-teal-800 font-medium">
                    {ref.specialist.name} — {ref.specialist.facilityName}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingRef(ref)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>
                  {(!ref.coordinatorStatus || ref.coordinatorStatus === 'Pending') && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(ref.id, 'Received')}
                      className="rounded-lg bg-[#0F2A56] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Mark as Received
                    </button>
                  )}
                  {ref.coordinatorStatus === 'Received' && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(ref.id, 'Evaluated')}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Mark as Evaluated
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900">
          Approved Nutrition &amp; Pediatric Centers
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {specialists.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-1.5 text-xs">
              <p className="text-sm font-bold text-[#0F2A56]">{s.name}</p>
              <p className="font-medium text-teal-700">{s.specialty}</p>
              <p className="text-slate-700">{s.facilityName}</p>
              {s.phone && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-teal-700" /> {s.phone}
                </p>
              )}
              {s.email && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-teal-700" /> {s.email}
                </p>
              )}
              {s.address && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" /> {s.address}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {viewingRef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Referral Details — {viewingRef.id}
                </h3>
                <p className="text-xs text-slate-500">
                  {viewingRef.groupName} ({viewingRef.groupAssessmentId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingRef(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                  Priority: {viewingRef.priority}
                </span>
                <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-800">
                  Coordinator Status: {viewingRef.coordinatorStatus || 'Pending'}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                <p className="font-semibold text-slate-900">Referral Reason</p>
                <p className="text-slate-700">{viewingRef.reason}</p>
                {viewingRef.recommendedTimeframe && (
                  <p className="text-slate-500">
                    Timeframe: {viewingRef.recommendedTimeframe}
                  </p>
                )}
              </div>

              {viewingRef.specialist && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3 space-y-1">
                  <p className="text-sm font-bold text-[#0F2A56]">
                    {viewingRef.specialist.name}
                  </p>
                  <p className="font-medium text-teal-700">
                    {viewingRef.specialist.specialty} — {viewingRef.specialist.facilityName}
                  </p>
                  {viewingRef.specialist.phone && <p>Phone: {viewingRef.specialist.phone}</p>}
                  {viewingRef.specialist.email && <p>Email: {viewingRef.specialist.email}</p>}
                  {viewingRef.specialist.address && <p>Address: {viewingRef.specialist.address}</p>}
                  {viewingRef.specialist.availability && (
                    <p>Availability: {viewingRef.specialist.availability}</p>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`/parent/children/${viewingRef.groupAssessmentId}`}
                  className="rounded-lg bg-[#0F2A56] px-4 py-2 font-semibold text-white hover:bg-slate-800"
                >
                  Open Full Report
                </Link>
                <button
                  type="button"
                  onClick={() => setViewingRef(null)}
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
