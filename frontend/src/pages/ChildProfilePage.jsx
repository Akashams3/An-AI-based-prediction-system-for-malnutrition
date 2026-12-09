import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Activity,
  AlertTriangle,
  Apple,
  Stethoscope,
  Plus,
} from 'lucide-react';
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
  createAdminDietPlan,
  createAdminReferral,
  getAdminGroupDetail,
  updateGroupAdminStatus,
} from '../services/adminService';
import { getDietGuidelines, getSpecialists } from '../services/publicService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import RiskBadge from '../components/common/RiskBadge';
import AlertCard from '../components/common/AlertCard';

export default function ChildProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [specialists, setSpecialists] = useState([]);
  const [guidelines, setGuidelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showDietForm, setShowDietForm] = useState(false);
  const [selectedGuidelineIds, setSelectedGuidelineIds] = useState([]);
  const [dietNotes, setDietNotes] = useState('');

  const [showRefForm, setShowRefForm] = useState(false);
  const [refForm, setRefForm] = useState({
    specialist_id: '',
    priority: 'Routine',
    reason: '',
    recommended_timeframe: '',
  });

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const [res, specs, gList] = await Promise.all([
        getAdminGroupDetail(id),
        getSpecialists().catch(() => []),
        getDietGuidelines().catch(() => []),
      ]);
      setDetail(res);
      setSpecialists(specs);
      setGuidelines(gList);
    } catch (err) {
      setError(err.message || 'Unable to load group assessment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleMarkAlertReviewed = async (alertId) => {
    try {
      await reviewAdminAlert(alertId, { status: 'Reviewed' });
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkAlertResolved = async (alertId) => {
    try {
      await reviewAdminAlert(alertId, { status: 'Resolved' });
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateAdminStatus = async (newStatus) => {
    try {
      await updateGroupAdminStatus(id, newStatus);
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateDietPlan = async (e) => {
    e.preventDefault();
    try {
      await createAdminDietPlan({
        group_assessment_id: id,
        guideline_ids: selectedGuidelineIds,
        custom_notes: dietNotes.trim() || null,
      });
      setShowDietForm(false);
      setSelectedGuidelineIds([]);
      setDietNotes('');
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    if (!refForm.reason.trim()) return;
    try {
      await createAdminReferral({
        group_assessment_id: id,
        specialist_id: refForm.specialist_id ? Number(refForm.specialist_id) : null,
        priority: refForm.priority,
        reason: refForm.reason.trim(),
        recommended_timeframe: refForm.recommended_timeframe.trim() || null,
      });
      setShowRefForm(false);
      setRefForm({ specialist_id: '', priority: 'Routine', reason: '', recommended_timeframe: '' });
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner message="Loading group assessment profile..." />;
  if (error || !detail?.assessment) {
    return (
      <ErrorMessage
        title="Assessment Unavailable"
        message={error || 'Record not found.'}
        onRetry={loadDetail}
      />
    );
  }

  const { assessment: a, alerts, dietPlans, referrals } = detail;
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
          onClick={() => navigate('/admin/children')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Records
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{a.groupName}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {a.id} • {a.districtName}, {a.stateName} • {a.assessmentDate}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {a.recommendedFollowup}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RiskBadge status={a.riskStatus} size="lg" />
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                a.adminStatus === 'Evaluated'
                  ? 'bg-emerald-50 text-emerald-700'
                  : a.adminStatus === 'Received'
                    ? 'bg-blue-50 text-[#2563EB]'
                    : 'bg-amber-50 text-amber-800'
              }`}
            >
              Admin Status: {a.adminStatus || 'Pending'}
            </span>
            {(!a.adminStatus || a.adminStatus === 'Pending') && (
              <button
                type="button"
                onClick={() => handleUpdateAdminStatus('Received')}
                className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
              >
                Mark as Received
              </button>
            )}
            {a.adminStatus === 'Received' && (
              <button
                type="button"
                onClick={() => handleUpdateAdminStatus('Evaluated')}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Mark as Evaluated
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Predicted Stunting</p>
            <p className="mt-1 text-2xl font-bold text-[#1E3A8A]">{a.stuntingPct}%</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Predicted Wasting</p>
            <p className="mt-1 text-2xl font-bold text-[#1E3A8A]">{a.wastingPct}%</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Predicted Underweight</p>
            <p className="mt-1 text-2xl font-bold text-[#1E3A8A]">{a.underweightPct}%</p>
          </div>
        </div>

        {a.contributingFactors?.length > 0 && (
          <p className="mt-4 text-xs text-slate-700">
            <strong>Contributing Factors:</strong> {a.contributingFactors.join(' • ')}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Activity className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-semibold text-slate-900">
              Prevalence Breakdown (%)
            </h3>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" />
                <YAxis unit="%" />
                <Tooltip formatter={(v) => [`${v}%`, 'Prevalence']} />
                <Bar dataKey="pct" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <AlertTriangle className="h-5 w-5 text-[#DC2626]" />
            <h3 className="text-base font-semibold text-slate-900">
              Early Warning Alerts ({alerts.length})
            </h3>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-slate-500">No alerts for this group assessment.</p>
          ) : (
            <div className="space-y-3">
              {alerts.map((al) => (
                <AlertCard
                  key={al.id}
                  alert={{ ...al, childName: al.groupName, childId: al.groupAssessmentId || al.stateName }}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Diet Plans & Specialist Referrals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Apple className="h-5 w-5 text-[#16A34A]" />
              <h3 className="text-base font-semibold text-slate-900">
                Community Diet Plans ({dietPlans.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowDietForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Assign Plan
            </button>
          </div>

          {showDietForm && (
            <form onSubmit={handleCreateDietPlan} className="mb-4 space-y-2.5 rounded-lg bg-slate-50 p-3">
              <div className="max-h-40 space-y-1.5 overflow-y-auto">
                {guidelines.map((g) => (
                  <label key={g.id} className="flex cursor-pointer items-center gap-2 text-xs text-slate-800">
                    <input
                      type="checkbox"
                      checked={selectedGuidelineIds.includes(g.id)}
                      onChange={() =>
                        setSelectedGuidelineIds((prev) =>
                          prev.includes(g.id) ? prev.filter((x) => x !== g.id) : [...prev, g.id]
                        )
                      }
                    />
                    <span className="font-medium">{g.title}</span>
                  </label>
                ))}
              </div>
              <input
                type="text"
                placeholder="Additional notes (optional)"
                value={dietNotes}
                onChange={(e) => setDietNotes(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button type="submit" className="rounded-md bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white">
                Assign Selected Guidelines
              </button>
            </form>
          )}

          {dietPlans.length === 0 ? (
            <p className="text-xs text-slate-500">No community diet plans assigned yet.</p>
          ) : (
            <div className="space-y-2.5">
              {dietPlans.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                  {p.selectedGuidelines?.map((g) => (
                    <p key={g.id}><strong>{g.title}:</strong> {g.indianDietExamples}</p>
                  ))}
                  {p.proteinGuidance && <p><strong>Protein:</strong> {p.proteinGuidance}</p>}
                  {p.micronutrientGuidance && <p><strong>Micronutrients:</strong> {p.micronutrientGuidance}</p>}
                  {p.mealFrequencyGuidance && <p><strong>Meal Frequency:</strong> {p.mealFrequencyGuidance}</p>}
                  {p.customNotes && <p><strong>Notes:</strong> {p.customNotes}</p>}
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
                NRC / Specialist Referrals ({referrals.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowRefForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB]"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Referral
            </button>
          </div>

          {showRefForm && (
            <form onSubmit={handleCreateReferral} className="mb-4 space-y-2 rounded-lg bg-slate-50 p-3">
              <select
                value={refForm.specialist_id}
                onChange={(e) => setRefForm({ ...refForm, specialist_id: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              >
                <option value="">Select Center (Optional)</option>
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
                  placeholder="Timeframe"
                  value={refForm.recommended_timeframe}
                  onChange={(e) => setRefForm({ ...refForm, recommended_timeframe: e.target.value })}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Referral reason..."
                value={refForm.reason}
                onChange={(e) => setRefForm({ ...refForm, reason: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button type="submit" className="rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white">
                Save Referral
              </button>
            </form>
          )}

          {referrals.length === 0 ? (
            <p className="text-xs text-slate-500">No referrals created yet.</p>
          ) : (
            <div className="space-y-2.5">
              {referrals.map((r) => (
                <div key={r.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{r.id} • {r.priority}</span>
                    <span>{r.status}</span>
                  </div>
                  <p>{r.reason}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
