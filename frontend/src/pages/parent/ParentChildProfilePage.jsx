import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Activity, Trash2, ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  deleteCoordinatorAssessment,
  getCoordinatorAssessmentDetail,
} from '../../services/parentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import RiskBadge from '../../components/common/RiskBadge';
import ConfirmationModal from '../../components/common/ConfirmationModal';

export default function ParentChildProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setLoading(true);
    getCoordinatorAssessmentDetail(id)
      .then(setDetail)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    try {
      await deleteCoordinatorAssessment(id);
      navigate('/parent/history', { replace: true });
    } catch (err) {
      setError(err.message);
      setConfirmDelete(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading group prediction detail..." />;

  const a = detail?.assessment;
  if (error || !a) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">
          Assessment Unavailable
        </h2>
        <p className="mt-1 text-sm text-slate-600">{error || 'Record not found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/parent/history')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F2A56] px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to History
        </button>
      </div>
    );
  }

  const chartData = [
    { name: 'Stunting', pct: a.stuntingPct },
    { name: 'Wasting', pct: a.wastingPct },
    { name: 'Underweight', pct: a.underweightPct },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/parent/history')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to History
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
          <Link
            to={`/parent/guidance?assessmentId=${encodeURIComponent(a.id)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white"
          >
            View Guidance
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{a.groupName}</h2>
            <p className="text-sm text-slate-500">
              {a.id} • {a.districtName}, {a.stateName} • {a.assessmentDate}
            </p>
          </div>
          <RiskBadge status={a.riskStatus} size="lg" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Predicted Stunting</p>
            <p className="mt-1 text-2xl font-bold text-[#0F2A56]">{a.stuntingPct}%</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Predicted Wasting</p>
            <p className="mt-1 text-2xl font-bold text-[#0F2A56]">{a.wastingPct}%</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Predicted Underweight</p>
            <p className="mt-1 text-2xl font-bold text-[#0F2A56]">{a.underweightPct}%</p>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-700">{a.explanation}</p>
        {a.contributingFactors?.length > 0 && (
          <p className="mt-2 text-xs text-slate-600">
            <strong>Contributing Factors:</strong> {a.contributingFactors.join(' • ')}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#2563EB]" />
          <h3 className="text-base font-bold text-slate-900">
            Predicted Malnutrition Prevalence (%)
          </h3>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" />
              <YAxis unit="%" />
              <Tooltip formatter={(v) => [`${v}%`, 'Prevalence']} />
              <Bar dataKey="pct" fill="#0F766E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <ConfirmationModal
        isOpen={confirmDelete}
        title="Delete Group Assessment"
        message={`Delete assessment ${a.id} (${a.groupName})?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
