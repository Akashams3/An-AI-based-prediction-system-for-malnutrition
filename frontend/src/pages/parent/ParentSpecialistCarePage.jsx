import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  ShieldAlert,
  ClipboardCheck,
  CalendarCheck,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { getParentReferrals } from '../../services/parentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

/**
 * Doctor / Specialist Recommendations & Directory page backed by MySQL.
 */
export default function ParentSpecialistCarePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReferrals = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getParentReferrals();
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

  if (loading) {
    return <LoadingSpinner message="Loading specialist care and referrals..." />;
  }

  if (error) {
    return (
      <ErrorMessage
        title="Unable to load Specialist Care"
        message={error}
        onRetry={loadReferrals}
      />
    );
  }

  const referrals = data?.referrals || [];
  const specialists = data?.specialists || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
            Clinical Referral Guidance
          </span>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Specialist Care &amp; Doctor Recommendations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Child specialist referrals and approved pediatric nutrition clinics from the database.
          </p>
        </div>

        <Link
          to="/parent/assessment"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A56] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#1E3A8A]"
        >
          <ClipboardCheck className="h-4 w-4" />
          Go to Nutritional Assessment
        </Link>
      </div>

      {/* Active Referrals */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-800">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              My Children&apos;s Specialist Referrals ({referrals.length})
            </h3>
            <p className="text-xs text-slate-500">
              Clinician-issued or risk-triggered pediatric referrals
            </p>
          </div>
        </div>

        {referrals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
            <Stethoscope className="mx-auto h-9 w-9 text-[#0F2A56]" />
            <h4 className="mt-3 text-sm font-bold text-slate-900">
              No Active Specialist Referrals
            </h4>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-slate-600">
              When a clinician creates a referral or an assessment triggers
              priority clinical review, the details and follow-up timeframe will
              appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {referrals.map((ref) => (
              <div
                key={ref.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {ref.childName} ({ref.childId}) — {ref.id}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                      Priority: {ref.priority}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#1E3A8A]">
                      {ref.status}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-700">{ref.reason}</p>
                {ref.specialist && (
                  <p className="mt-1.5 text-xs font-medium text-teal-800">
                    Referred To: {ref.specialist.name} ({ref.specialist.facilityName})
                  </p>
                )}
                {ref.recommendedTimeframe && (
                  <p className="mt-1 text-xs text-slate-500">
                    Recommended Timeframe: {ref.recommendedTimeframe}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pediatric Specialist Directory */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900">
          Available Pediatric &amp; Nutrition Clinics
        </h3>
        {specialists.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">No clinics listed.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {specialists.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
              >
                <p className="text-sm font-bold text-[#0F2A56]">{s.name}</p>
                <p className="text-xs font-medium text-teal-700">{s.specialty}</p>
                <p className="text-xs text-slate-700">{s.facilityName}</p>
                <div className="space-y-1 pt-1 text-xs text-slate-600">
                  {s.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-teal-700" />
                      {s.phone}
                    </p>
                  )}
                  {s.email && (
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-teal-700" />
                      {s.email}
                    </p>
                  )}
                  {s.address && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-teal-700" />
                      {s.address}
                    </p>
                  )}
                  {s.availability && (
                    <p className="text-[11px] text-slate-500">
                      Hours: {s.availability}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Visit Preparation Checklist */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CalendarCheck className="h-5 w-5 text-teal-700" />
            <h3 className="text-base font-bold text-slate-900">
              Preparing for a Pediatric Visit
            </h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
            <li>• Bring your child&apos;s previous growth records and measurement dates.</li>
            <li>• Note recent appetite changes, meal patterns, or illnesses.</li>
            <li>• Share any nutritional supplements or medications currently taken.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-6">
          <div className="flex items-center gap-2.5 text-amber-950">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            <h3 className="text-base font-bold">
              When to Seek Immediate Clinical Care
            </h3>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-amber-900 sm:text-sm">
            Consult a licensed pediatrician or primary health center immediately
            if a child shows persistent refusal to feed, severe lethargy, visible
            swelling in feet or face, repeated vomiting, or sudden weight loss.
          </p>
        </div>
      </section>
    </div>
  );
}
