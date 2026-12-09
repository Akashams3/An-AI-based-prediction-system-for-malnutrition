import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  ClipboardCheck,
  History,
  Activity,
  Apple,
  Stethoscope,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getCoordinatorDashboard } from '../../services/parentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';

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
      const res = await getCoordinatorDashboard();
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

  if (loading) return <LoadingSpinner message="Loading coordinator dashboard..." />;
  if (error) return <ErrorMessage title="Dashboard Error" message={error} onRetry={loadDashboard} />;

  const assessments = data?.assessments || [];
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0F2A56] to-[#134E4A] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-200">
              Community &amp; Regional Coordinator Portal
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome, {user?.fullName || 'Coordinator'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Run group and district-level malnutrition predictions (Stunting,
              Wasting, Underweight %) and track community interventions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/parent/children"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-sm hover:bg-teal-400"
            >
              <MapPin className="h-4 w-4" />
              Explore Districts
            </Link>
            <Link
              to="/parent/assessment"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <ClipboardCheck className="h-4 w-4" />
              Run Group Prediction
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-blue-50 p-2 text-[#0F2A56]">
              <Activity className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">Group Predictions</h4>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalAssessments || 0}</p>
          <p className="text-xs text-slate-500">Saved under your account</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-red-50 p-2 text-[#DC2626]">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">High Risk Groups</h4>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#DC2626]">{stats.highRiskCount || 0}</p>
          <p className="text-xs text-slate-500">{stats.moderateRiskCount || 0} moderate risk</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <Apple className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">Diet Plans</h4>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.dietPlansCount || 0}</p>
          <Link to="/parent/guidance" className="text-xs font-semibold text-emerald-700">
            View Guidance →
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-sky-50 p-2 text-sky-800">
              <Stethoscope className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">Active Referrals</h4>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.activeReferrals || 0}</p>
          <Link to="/parent/specialist-care" className="text-xs font-semibold text-sky-800">
            Specialist Care →
          </Link>
        </div>
      </div>

      {/* Recent Group Predictions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0F2A56]">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Recent Group Assessments
              </h3>
              <p className="text-xs text-slate-500">
                Predicted Stunting, Wasting &amp; Underweight rates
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

        {assessments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center text-xs text-slate-500 sm:text-sm">
            No group predictions submitted yet. Click &ldquo;Run Group Prediction&rdquo;
            to forecast district or community malnutrition rates.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {assessments.slice(0, 5).map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(`/parent/children/${item.id}`)}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.groupName}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({item.id})
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.assessmentDate} • Stunting: {item.stuntingPct}% • Wasting:{' '}
                    {item.wastingPct}% • Underweight: {item.underweightPct}%
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <RiskBadge status={item.riskStatus} />
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
