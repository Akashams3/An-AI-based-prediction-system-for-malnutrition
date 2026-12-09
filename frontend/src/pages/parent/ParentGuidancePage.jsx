import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Activity, Apple, ClipboardCheck, Eye, ShieldAlert, X } from 'lucide-react';
import {
  getCoordinatorGuidance,
  updateCoordinatorDietPlanStatus,
} from '../../services/parentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';

export default function ParentGuidancePage() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('assessmentId') || '';

  const [selectedId, setSelectedId] = useState(initialId);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewingPlan, setViewingPlan] = useState(null);

  const loadGuidance = async (id = '') => {
    setLoading(true);
    setError('');
    try {
      const res = await getCoordinatorGuidance(id);
      setData(res);
      if (!id && res.selectedAssessment?.id) {
        setSelectedId(res.selectedAssessment.id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load guidance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGuidance(selectedId);
  }, [selectedId]);

  const handleDietStatus = async (planId, newStatus) => {
    try {
      const updated = await updateCoordinatorDietPlanStatus(planId, newStatus);
      setData((prev) => ({
        ...prev,
        dietPlans: (prev.dietPlans || []).map((p) => (p.id === planId ? updated : p)),
      }));
    } catch (err) {
      setError(err.message || 'Failed to update diet plan status.');
    }
  };

  if (loading) return <LoadingSpinner message="Loading risk and nutrition guidance..." />;
  if (error) return <ErrorMessage title="Guidance Error" message={error} onRetry={() => loadGuidance(selectedId)} />;

  const assessments = data?.assessments || [];
  const selected = data?.selectedAssessment || null;
  const dietPlans = data?.dietPlans || [];
  const guidelines = data?.guidelines || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Risk &amp; Community Diet Guidance
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            AI prevalence outputs and targeted community nutrition interventions.
          </p>
        </div>

        {assessments.length > 0 && (
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-sm"
          >
            {assessments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.groupName} ({a.id})
              </option>
            ))}
          </select>
        )}
      </div>

      {!selected ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ClipboardCheck className="mx-auto h-10 w-10 text-teal-700" />
          <h3 className="mt-3 text-base font-bold text-slate-900">
            No Group Assessments Yet
          </h3>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Run a district or group prediction first to view targeted risk analysis.
          </p>
          <Link
            to="/parent/assessment"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Run Group Prediction
          </Link>
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-[#0F2A56]" />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {selected.groupName} ({selected.id})
                </h3>
                <p className="text-xs text-slate-500">
                  {selected.districtName}, {selected.stateName} • {selected.assessmentDate}
                </p>
              </div>
            </div>
            <RiskBadge status={selected.riskStatus} size="lg" />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Predicted Stunting</p>
              <p className="mt-1 text-2xl font-bold text-[#0F2A56]">{selected.stuntingPct}%</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Predicted Wasting</p>
              <p className="mt-1 text-2xl font-bold text-[#0F2A56]">{selected.wastingPct}%</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Predicted Underweight</p>
              <p className="mt-1 text-2xl font-bold text-[#0F2A56]">{selected.underweightPct}%</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-700">
            <strong>Follow-up:</strong> {selected.recommendedFollowup}
          </p>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <Apple className="h-5 w-5 text-emerald-700" />
          <h3 className="text-base font-bold text-slate-900">
            Community Nutrition Guidelines
          </h3>
        </div>

        {selected && (
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Assigned Diet Plans for {selected.groupName} ({selected.id})
            </h4>
            {dietPlans.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                No diet plan has been assigned by Admin for report {selected.id} yet.
              </p>
            ) : (
              dietPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        plan.coordinatorStatus === 'Evaluated'
                          ? 'bg-emerald-100 text-emerald-800'
                          : plan.coordinatorStatus === 'Received'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Status: {plan.coordinatorStatus || 'Pending'}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setViewingPlan(plan)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                      {(!plan.coordinatorStatus || plan.coordinatorStatus === 'Pending') && (
                        <button
                          type="button"
                          onClick={() => handleDietStatus(plan.id, 'Received')}
                          className="rounded-lg bg-[#0F2A56] px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Mark as Received
                        </button>
                      )}
                      {plan.coordinatorStatus === 'Received' && (
                        <button
                          type="button"
                          onClick={() => handleDietStatus(plan.id, 'Evaluated')}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Mark as Evaluated
                        </button>
                      )}
                    </div>
                  </div>
                {plan.selectedGuidelines?.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {plan.selectedGuidelines.map((g) => (
                      <div key={g.id} className="rounded-lg border border-emerald-100 bg-white p-3">
                        <p className="font-bold text-slate-900">
                          {g.title}{' '}
                          <span className="text-[11px] font-medium text-emerald-700">
                            ({g.category})
                          </span>
                        </p>
                        <p className="mt-1 text-slate-600">{g.summary}</p>
                        <p className="mt-1 text-slate-700">
                          <strong>Foods:</strong> {g.indianDietExamples}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {plan.proteinGuidance && <p><strong>Protein:</strong> {plan.proteinGuidance}</p>}
                {plan.micronutrientGuidance && <p><strong>Micronutrients:</strong> {plan.micronutrientGuidance}</p>}
                {plan.mealFrequencyGuidance && <p><strong>Meal Frequency:</strong> {plan.mealFrequencyGuidance}</p>}
                {plan.customNotes && (
                  <p className="text-slate-700"><strong>Notes:</strong> {plan.customNotes}</p>
                )}
              </div>
              ))
            )}
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Community nutrition guidance supports public health planning and does
            not replace individualized medical care.
          </span>
        </div>
      </section>

      {viewingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Diet Plan Details — {viewingPlan.groupName}
                </h3>
                <p className="text-xs text-slate-500">
                  Report {viewingPlan.groupAssessmentId} • Assigned{' '}
                  {viewingPlan.createdAt?.slice(0, 10)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingPlan(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                  Status: {viewingPlan.coordinatorStatus || 'Pending'}
                </span>
                {viewingPlan.coordinatorReceivedAt && (
                  <span className="text-slate-500">
                    Received: {viewingPlan.coordinatorReceivedAt.slice(0, 10)}
                  </span>
                )}
                {viewingPlan.coordinatorEvaluatedAt && (
                  <span className="text-slate-500">
                    Evaluated: {viewingPlan.coordinatorEvaluatedAt.slice(0, 10)}
                  </span>
                )}
              </div>

              {viewingPlan.selectedGuidelines?.map((g) => (
                <div key={g.id} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{g.title}</p>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {g.category} • {g.ageGroupLabel}
                    </span>
                  </div>
                  <p className="text-slate-700">{g.summary}</p>
                  <p className="text-slate-800">
                    <strong>Recommended Indian Foods:</strong> {g.indianDietExamples}
                  </p>
                  <p className="text-[11px] text-slate-500">{g.clinicalDisclaimer}</p>
                </div>
              ))}

              {viewingPlan.customNotes && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="font-semibold text-slate-800">Admin Notes</p>
                  <p className="mt-1 text-slate-700">{viewingPlan.customNotes}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`/parent/children/${viewingPlan.groupAssessmentId}`}
                  className="rounded-lg bg-[#0F2A56] px-4 py-2 font-semibold text-white hover:bg-slate-800"
                >
                  Open Full Report
                </Link>
                <button
                  type="button"
                  onClick={() => setViewingPlan(null)}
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
