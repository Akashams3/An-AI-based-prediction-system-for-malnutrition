import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  ClipboardCheck,
  History,
  ShieldAlert,
  Info,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  deleteParentChild,
  getParentChildDetail,
} from '../../services/parentService';
import { resolveMediaUrl } from '../../services/apiClient';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import RiskBadge from '../../components/common/RiskBadge';
import ConfirmationModal from '../../components/common/ConfirmationModal';

/**
 * Individual child profile fetched from MySQL strictly for the authenticated Parent / Guardian.
 */
export default function ParentChildProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    getParentChildDetail(id)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Child profile unavailable.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDelete = async () => {
    try {
      await deleteParentChild(id);
      navigate('/parent/children', { replace: true });
    } catch (err) {
      setError(err.message);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading child profile..." />;
  }

  const child = detail?.child;
  if (error || !child) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Child Profile Unavailable
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
          {error ||
            'This child record does not exist or is not associated with your parent account.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/parent/children')}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0F2A56] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Children
        </button>
      </div>
    );
  }

  const childAssessments = detail.assessments || [];
  const growthHistory = detail.growthHistory || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/parent/children')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Children
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove Child
          </button>
          <Link
            to={`/parent/assessment?childId=${encodeURIComponent(child.id)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800"
          >
            <ClipboardCheck className="h-4 w-4" />
            Start Nutritional Assessment
          </Link>
        </div>
      </div>

      {/* Profile Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          {child.photoUrl ? (
            <img
              src={resolveMediaUrl(child.photoUrl)}
              alt={child.name}
              className="h-24 w-24 rounded-2xl object-cover ring-1 ring-slate-200"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#0F2A56] text-white">
              <User className="h-10 w-10 text-teal-300" />
            </div>
          )}

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold text-slate-900">{child.name}</h2>
              <RiskBadge status={child.riskStatus} />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Child ID: {child.id} • {child.ageDisplay} • {child.gender}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Last Updated: {child.lastUpdated || '—'}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Latest Height</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {child.heightCm ?? '—'} cm
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Latest Weight</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {child.weightKg ?? '—'} kg
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">MUAC (Optional)</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {child.muacCm ? `${child.muacCm} cm` : 'Not provided'}
            </p>
          </div>
        </div>
      </section>

      {/* Growth Progress Chart */}
      {growthHistory.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <TrendingUp className="h-5 w-5 text-teal-700" />
            <h3 className="text-base font-bold text-slate-900">
              Growth Measurement Trend
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#0F766E" strokeWidth={2.5} />
                <Line yAxisId="right" type="monotone" dataKey="heightCm" name="Height (cm)" stroke="#2563EB" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Child Assessment History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <History className="h-5 w-5 text-[#0F2A56]" />
          <h3 className="text-base font-bold text-slate-900">
            Assessment History for {child.name}
          </h3>
        </div>

        {childAssessments.length === 0 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-xs text-slate-600 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <span>
              No assessments submitted for {child.name} yet. Click &ldquo;Start
              Nutritional Assessment&rdquo; above to submit a screening.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {childAssessments.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{item.id}</p>
                  <p className="text-xs text-slate-500">
                    {item.assessmentDate} • {item.heightCm} cm / {item.weightKg} kg •
                    MUAC: {item.muacCm ? `${item.muacCm} cm` : 'Not provided'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <RiskBadge status={item.statusLabel} />
                  <Link
                    to={`/parent/guidance?childId=${encodeURIComponent(child.id)}`}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    Guidance
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmationModal
        isOpen={confirmDelete}
        title="Delete Child Profile"
        message={`Are you sure you want to delete ${child.name} (${child.id}) and all associated assessment records?`}
        confirmLabel="Delete Child"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
