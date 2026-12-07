import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UserPlus,
  ClipboardCheck,
  Users,
  History,
  Activity,
  Apple,
  Stethoscope,
  Info,
  ArrowRight,
  Scale,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getParentDashboard } from '../../services/parentService';
import { resolveMediaUrl } from '../../services/apiClient';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';

/**
 * Parent / Guardian Dashboard displaying real database-backed children,
 * assessments, and AI/nutrition/specialist summaries.
 */
export default function ParentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getParentDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading your family dashboard..." />;
  }

  if (error) {
    return <ErrorMessage title="Dashboard Error" message={error} onRetry={loadDashboard} />;
  }

  const myChildren = data?.children || [];
  const myAssessments = data?.assessments || [];
  const stats = data?.stats || {};
  const aiStatus = data?.aiStatus || {};

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0F2A56] to-[#134E4A] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-200">
              Parent / Guardian Portal
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome, {user?.fullName || 'Parent / Guardian'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Monitor your registered children&apos;s growth records, submit
              anthropometric measurements for nutritional screening, and follow
              diet and specialist care guidance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/parent/register-child"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition-colors hover:bg-teal-400"
            >
              <UserPlus className="h-4 w-4" />
              Register Child
            </Link>
            <Link
              to="/parent/assessment"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <ClipboardCheck className="h-4 w-4" />
              Start Nutritional Assessment
            </Link>
          </div>
        </div>
      </section>

      {!aiStatus.aiConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>{aiStatus.message}</p>
        </div>
      )}

      {/* My Children */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">My Children</h3>
              <p className="text-xs text-slate-500">
                Showing children registered under {user?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/parent/children"
              className="text-xs font-semibold text-[#0F2A56] hover:text-teal-700"
            >
              View All ({myChildren.length})
            </Link>
            <Link
              to="/parent/register-child"
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register Child
            </Link>
          </div>
        </div>

        {myChildren.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <Users className="h-6 w-6" />
            </div>
            <h4 className="mt-3 text-base font-bold text-slate-900">
              No Children Registered Yet
            </h4>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
              Register your child to record their age, height, weight, optional
              MUAC, and an optional reference photo in MySQL.
            </p>
            <Link
              to="/parent/register-child"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
            >
              <UserPlus className="h-4 w-4" />
              Register Child
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {myChildren.map((child) => (
              <div
                key={child.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 transition-shadow hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {child.photoUrl ? (
                        <img
                          src={resolveMediaUrl(child.photoUrl)}
                          alt={child.name}
                          className="h-12 w-12 rounded-xl object-cover ring-1 ring-slate-200"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F2A56] text-white">
                          <User className="h-5 w-5 text-teal-300" />
                        </div>
                      )}
                      <div>
                        <h4 className="text-base font-bold text-slate-900">
                          {child.name}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {child.id} • {child.ageDisplay} • {child.gender}
                        </p>
                      </div>
                    </div>

                    <RiskBadge status={child.riskStatus} />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <div>
                      <span className="block text-[11px] text-slate-400">Height</span>
                      <span className="font-semibold text-slate-800">
                        {child.heightCm ?? '—'} cm
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-400">Weight</span>
                      <span className="font-semibold text-slate-800">
                        {child.weightKg ?? '—'} kg
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-400">MUAC</span>
                      <span className="font-semibold text-slate-800">
                        {child.muacCm ? `${child.muacCm} cm` : 'Not set'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                  <span className="text-[11px] font-medium text-slate-500">
                    Updated: {child.lastUpdated || '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/parent/children/${child.id}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2A56] hover:text-teal-700"
                  >
                    View Profile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Assessment History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0F2A56]">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Recent Assessment History
              </h3>
              <p className="text-xs text-slate-500">
                Assessments belonging to your registered children
              </p>
            </div>
          </div>

          <Link
            to="/parent/history"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2A56] hover:text-teal-700"
          >
            View All History
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {myAssessments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center text-xs text-slate-500 sm:text-sm">
            No nutritional assessments submitted yet. Register a child and start
            an assessment to track progress here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {myAssessments.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.childName}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({item.id})
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Date: {item.assessmentDate} • {item.heightCm} cm / {item.weightKg} kg
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <RiskBadge status={item.statusLabel} />
                  <Link
                    to={`/parent/guidance?childId=${encodeURIComponent(item.childId)}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    View Results
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-blue-50 p-2 text-[#0F2A56]">
              <Activity className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">AI Risk Status</h4>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {aiStatus.aiConfigured
              ? 'AI screening engine is active for submitted assessments.'
              : 'AI inference module is awaiting configuration. Assessments are stored safely until enabled.'}
          </p>
          <Link
            to="/parent/guidance"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0F2A56] hover:text-teal-700"
          >
            Open Guidance View
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-teal-50 p-2 text-teal-700">
              <Scale className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">WHO Growth Indicators</h4>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {stats.totalAssessments || 0} assessment(s) recorded. Z-scores (WFA,
            HFA, WFH, BAZ) appear once evaluated.
          </p>
          <Link
            to="/parent/guidance"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
          >
            View Indicators
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <Apple className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">Diet Plans &amp; Guidance</h4>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {stats.dietPlansCount || 0} custom child diet plan(s) assigned, plus
            nutrition guidelines from the database.
          </p>
          <Link
            to="/parent/guidance"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
          >
            Explore Guidance
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-sky-50 p-2 text-sky-800">
              <Stethoscope className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">Specialist Care</h4>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {stats.activeReferrals || 0} active referral(s). View recommended
            pediatricians and community clinics.
          </p>
          <Link
            to="/parent/specialist-care"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sky-800 hover:text-sky-950"
          >
            Specialist Care
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
