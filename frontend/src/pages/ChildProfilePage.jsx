import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  ClipboardCheck,
  TrendingUp,
  AlertTriangle,
  Apple,
  Stethoscope,
  Plus,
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
  createAdminDietPlan,
  createAdminReferral,
  getAdminChildDetail,
  reviewAdminAlert,
} from '../services/adminService';
import { getSpecialists } from '../services/publicService';
import { resolveMediaUrl } from '../services/apiClient';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import RiskBadge from '../components/common/RiskBadge';
import AlertCard from '../components/common/AlertCard';

/**
 * Full clinical Child Profile page for Admin backed by MySQL.
 */
export default function ChildProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [specialists, setSpecialists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dietForm, setDietForm] = useState({
    protein_guidance: '',
    micronutrient_guidance: '',
    meal_frequency_guidance: '',
    custom_notes: '',
  });
  const [showDietForm, setShowDietForm] = useState(false);

  const [refForm, setRefForm] = useState({
    specialist_id: '',
    priority: 'Routine',
    reason: '',
    recommended_timeframe: '',
  });
  const [showRefForm, setShowRefForm] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const [res, specs] = await Promise.all([
        getAdminChildDetail(id),
        getSpecialists().catch(() => []),
      ]);
      setDetail(res);
      setSpecialists(specs);
    } catch (err) {
      setError(err.message || 'Unable to load child profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [id]);

  const handleMarkAlertReviewed = async (alertId) => {
    try {
      await reviewAdminAlert(alertId, { status: 'Reviewed' });
      loadProfile();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateDietPlan = async (e) => {
    e.preventDefault();
    try {
      await createAdminDietPlan({
        child_id: id,
        ...dietForm,
      });
      setShowDietForm(false);
      setDietForm({
        protein_guidance: '',
        micronutrient_guidance: '',
        meal_frequency_guidance: '',
        custom_notes: '',
      });
      loadProfile();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    if (!refForm.reason.trim()) return;
    try {
      await createAdminReferral({
        child_id: id,
        specialist_id: refForm.specialist_id ? Number(refForm.specialist_id) : null,
        priority: refForm.priority,
        reason: refForm.reason.trim(),
        recommended_timeframe: refForm.recommended_timeframe.trim() || null,
      });
      setShowRefForm(false);
      setRefForm({
        specialist_id: '',
        priority: 'Routine',
        reason: '',
        recommended_timeframe: '',
      });
      loadProfile();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading child clinical profile..." />;
  }

  if (error || !detail?.child) {
    return (
      <ErrorMessage
        title="Child Profile Unavailable"
        message={error || 'Child record not found.'}
        onRetry={loadProfile}
      />
    );
  }

  const { child, assessments, alerts, dietPlans, referrals, growthHistory } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/admin/children')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Children Records
        </button>

        <button
          type="button"
          onClick={() =>
            navigate(`/admin/nutritional-assessment?childId=${encodeURIComponent(child.id)}`)
          }
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
        >
          <ClipboardCheck className="h-4 w-4" />
          Record New Assessment
        </button>
      </div>

      {/* Child Overview */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {child.photoUrl ? (
            <img
              src={resolveMediaUrl(child.photoUrl)}
              alt={child.name}
              className="h-24 w-24 rounded-xl object-cover ring-1 ring-slate-200"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-blue-50 text-[#1E3A8A]">
              <User className="h-10 w-10" />
            </div>
          )}

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">{child.name}</h2>
              <RiskBadge status={child.riskStatus} size="lg" />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              ID: {child.id} • {child.ageDisplay} • {child.gender}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Guardian: {child.guardianName || '—'} ({child.guardianPhone || 'No phone'}) •
              Ward: {child.regionOrWard || '—'}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Latest Height</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {child.heightCm ?? '—'} cm
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Latest Weight</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {child.weightKg ?? '—'} kg
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Latest MUAC</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {child.muacCm ? `${child.muacCm} cm` : 'Not set'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Assessments Recorded</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {assessments.length}
            </p>
          </div>
        </div>
      </section>

      {/* Growth Chart + Alert Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <TrendingUp className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-semibold text-slate-900">
              Growth Progress Chart
            </h3>
          </div>
          {growthHistory.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              No longitudinal assessments yet.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growthHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#16A34A" strokeWidth={2.5} />
                  <Line yAxisId="right" type="monotone" dataKey="heightCm" name="Height (cm)" stroke="#2563EB" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <AlertTriangle className="h-5 w-5 text-[#DC2626]" />
            <h3 className="text-base font-semibold text-slate-900">
              Early Warning Alert Timeline ({alerts.length})
            </h3>
          </div>
          {alerts.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              No alerts flagged for this child.
            </div>
          ) : (
            <div className="max-h-60 space-y-3 overflow-y-auto">
              {alerts.map((al) => (
                <AlertCard
                  key={al.id}
                  alert={al}
                  onMarkReviewed={handleMarkAlertReviewed}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Assessment History */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
          Anthropometric &amp; Screening History ({assessments.length})
        </h3>
        {assessments.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">No assessments recorded yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {assessments.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {a.id} • {a.assessmentDate}
                  </p>
                  <p className="text-xs text-slate-500">
                    Height: {a.heightCm} cm • Weight: {a.weightKg} kg • MUAC:{' '}
                    {a.muacCm ? `${a.muacCm} cm` : '—'}
                  </p>
                </div>
                <RiskBadge status={a.statusLabel} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clinician Diet Plans & Specialist Referrals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Apple className="h-5 w-5 text-[#16A34A]" />
              <h3 className="text-base font-semibold text-slate-900">
                Child Diet Plans ({dietPlans.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowDietForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Assign Diet Plan
            </button>
          </div>

          {showDietForm && (
            <form onSubmit={handleCreateDietPlan} className="mb-4 space-y-2.5 rounded-lg bg-slate-50 p-3">
              <input
                type="text"
                placeholder="Protein guidance (e.g. Dal, egg, paneer daily)"
                value={dietForm.protein_guidance}
                onChange={(e) => setDietForm({ ...dietForm, protein_guidance: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Micronutrient guidance (e.g. Ragi + vitamin C)"
                value={dietForm.micronutrient_guidance}
                onChange={(e) => setDietForm({ ...dietForm, micronutrient_guidance: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Meal frequency (e.g. 5 small meals/day)"
                value={dietForm.meal_frequency_guidance}
                onChange={(e) => setDietForm({ ...dietForm, meal_frequency_guidance: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-md bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save Diet Plan
              </button>
            </form>
          )}

          {dietPlans.length === 0 ? (
            <p className="text-xs text-slate-500">No child-specific diet plans assigned yet.</p>
          ) : (
            <div className="space-y-2.5">
              {dietPlans.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                  <p><strong>Protein:</strong> {p.proteinGuidance || '—'}</p>
                  <p><strong>Micronutrients:</strong> {p.micronutrientGuidance || '—'}</p>
                  <p><strong>Frequency:</strong> {p.mealFrequencyGuidance || '—'}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-base font-semibold text-slate-900">
                Specialist Referrals ({referrals.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowRefForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Referral
            </button>
          </div>

          {showRefForm && (
            <form onSubmit={handleCreateReferral} className="mb-4 space-y-2.5 rounded-lg bg-slate-50 p-3">
              <select
                value={refForm.specialist_id}
                onChange={(e) => setRefForm({ ...refForm, specialist_id: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              >
                <option value="">Select Clinic / Specialist (Optional)</option>
                {specialists.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.facilityName}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={refForm.priority}
                  onChange={(e) => setRefForm({ ...refForm, priority: e.target.value })}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="Routine">Routine</option>
                  <option value="Priority">Priority</option>
                  <option value="Urgent">Urgent</option>
                </select>
                <input
                  type="text"
                  placeholder="Timeframe (e.g. Within 7 days)"
                  value={refForm.recommended_timeframe}
                  onChange={(e) => setRefForm({ ...refForm, recommended_timeframe: e.target.value })}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Clinical referral reason..."
                value={refForm.reason}
                onChange={(e) => setRefForm({ ...refForm, reason: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save Referral
              </button>
            </form>
          )}

          {referrals.length === 0 ? (
            <p className="text-xs text-slate-500">No referrals issued yet.</p>
          ) : (
            <div className="space-y-2.5">
              {referrals.map((r) => (
                <div key={r.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-slate-900">
                    <span>{r.id} • {r.priority}</span>
                    <span>{r.status}</span>
                  </div>
                  <p className="text-slate-700">{r.reason}</p>
                  {r.specialist && (
                    <p className="text-[#1E3A8A]">{r.specialist.name} ({r.specialist.facilityName})</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
