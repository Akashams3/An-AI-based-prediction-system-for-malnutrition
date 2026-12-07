import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Scale,
  Apple,
  Clock,
  ClipboardCheck,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { getParentGuidance } from '../../services/parentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';

/**
 * Displays real database-stored risk prediction results (once AI populates them),
 * WHO indicators, child-specific diet plans, and MySQL nutrition guidelines.
 */
export default function ParentGuidancePage() {
  const [searchParams] = useSearchParams();
  const initialChildId = searchParams.get('childId') || '';

  const [selectedChildId, setSelectedChildId] = useState(initialChildId);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadGuidance = async (childId = '') => {
    setLoading(true);
    setError('');
    try {
      const res = await getParentGuidance(childId);
      setData(res);
      if (!childId && res.selectedChild?.id) {
        setSelectedChildId(res.selectedChild.id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load guidance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGuidance(selectedChildId);
  }, [selectedChildId]);

  if (loading) {
    return <LoadingSpinner message="Loading risk and nutrition guidance..." />;
  }

  if (error) {
    return (
      <ErrorMessage
        title="Unable to load guidance"
        message={error}
        onRetry={() => loadGuidance(selectedChildId)}
      />
    );
  }

  const children = data?.children || [];
  const selectedChild = data?.selectedChild || null;
  const assessments = data?.assessments || [];
  const latestAssessment = assessments[0] || null;
  const prediction = latestAssessment?.prediction || null;
  const dietPlans = data?.dietPlans || [];
  const guidelines = data?.guidelines || [];
  const aiStatus = data?.aiStatus || {};

  const whoIndicators = [
    {
      code: 'WFA',
      name: 'Weight-for-Age Z-Score',
      value: prediction?.wfaZScore,
      status: prediction?.wfaStatus,
    },
    {
      code: 'HFA',
      name: 'Height-for-Age Z-Score',
      value: prediction?.hfaZScore,
      status: prediction?.hfaStatus,
    },
    {
      code: 'WFH',
      name: 'Weight-for-Height Z-Score',
      value: prediction?.wfhZScore,
      status: prediction?.wfhStatus,
    },
    {
      code: 'BAZ',
      name: 'BMI-for-Age Z-Score',
      value: prediction?.bazZScore,
      status: prediction?.bazStatus,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Risk &amp; Diet Guidance
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Nutritional assessments, WHO indicators, and dietary guidance
            retrieved from the database.
          </p>
        </div>

        {children.length > 0 && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="guidance-child-select"
              className="text-xs font-semibold text-slate-600"
            >
              Child:
            </label>
            <select
              id="guidance-child-select"
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-sm focus:border-[#0F2A56] focus:outline-none"
            >
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!aiStatus.aiConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>{aiStatus.message}</span>
        </div>
      )}

      {children.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center shadow-sm">
          <ClipboardCheck className="mx-auto h-10 w-10 text-teal-700" />
          <h3 className="mt-3 text-base font-bold text-slate-900">
            No Children Registered Yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 sm:text-sm">
            Register your child and submit measurements to view growth
            assessments and tailored guidance.
          </p>
          <Link
            to="/parent/register-child"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Register Child
          </Link>
        </div>
      ) : (
        <>
          {/* 1. Risk Prediction Container */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0F2A56]">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Risk Prediction Results{' '}
                    {selectedChild ? `— ${selectedChild.name}` : ''}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {latestAssessment
                      ? `Latest Assessment: ${latestAssessment.id} (${latestAssessment.assessmentDate})`
                      : 'No assessment submitted for this child yet'}
                  </p>
                </div>
              </div>
              {prediction ? (
                <RiskBadge status={prediction.predictedRiskCategory} />
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  <Clock className="h-3.5 w-3.5" />
                  Awaiting AI Configuration
                </span>
              )}
            </div>

            {!latestAssessment ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-600">
                No nutritional assessment submitted for {selectedChild?.name}{' '}
                yet.{' '}
                <Link
                  to={`/parent/assessment?childId=${encodeURIComponent(selectedChild?.id || '')}`}
                  className="font-semibold text-teal-700 underline"
                >
                  Submit one now
                </Link>
                .
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Predicted Risk Category
                  </p>
                  <div className="mt-2">
                    {prediction ? (
                      <RiskBadge status={prediction.predictedRiskCategory} size="lg" />
                    ) : (
                      <p className="text-sm font-bold text-slate-700">
                        Pending AI Analysis
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Key Contributing Factors
                  </p>
                  {prediction?.contributingFactors?.length ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {prediction.contributingFactors.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Populated once AI model evaluates assessment {latestAssessment.id}.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Recommended Follow-Up Window
                  </p>
                  <p className="mt-2 text-sm font-bold text-slate-700">
                    {prediction?.recommendedFollowupWindow || 'Pending AI Output'}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* 2. WHO Growth Indicators */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  WHO Growth Indicator Summary
                </h3>
                <p className="text-xs text-slate-500">
                  Z-scores stored in MySQL `risk_predictions` once AI service evaluates the assessment
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {whoIndicators.map((ind) => (
                <div
                  key={ind.code}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                >
                  <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-[#0F2A56]">
                    {ind.code}
                  </span>
                  <p className="mt-2 text-xs font-semibold text-slate-800">
                    {ind.name}
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {ind.value !== null && ind.value !== undefined
                      ? ind.value
                      : 'Pending AI'}
                  </p>
                  {ind.status && (
                    <p className="mt-0.5 text-xs text-teal-700">{ind.status}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* 3. Child Diet Plans & Database Nutrition Guidelines */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Apple className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Diet Recommendations
            </h3>
            <p className="text-xs text-slate-500">
              Clinician-assigned diet plans and nutrition guidelines loaded from MySQL
            </p>
          </div>
        </div>

        {dietPlans.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-teal-800">
              Personalized Diet Plans for {selectedChild?.name}
            </h4>
            {dietPlans.map((plan) => (
              <div
                key={plan.id}
                className="grid grid-cols-1 gap-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 md:grid-cols-3"
              >
                <div>
                  <p className="text-xs font-semibold text-emerald-900">Protein Guidance</p>
                  <p className="mt-1 text-xs text-slate-700">{plan.proteinGuidance || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-900">Micronutrients</p>
                  <p className="mt-1 text-xs text-slate-700">{plan.micronutrientGuidance || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-900">Meal Frequency</p>
                  <p className="mt-1 text-xs text-slate-700">{plan.mealFrequencyGuidance || '—'}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {guidelines.map((g) => (
            <div
              key={g.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  {g.category}
                </span>
                <span className="text-[11px] text-slate-500">
                  {g.ageGroupLabel} • {g.targetRiskLevel}
                </span>
              </div>
              <h4 className="mt-2.5 text-sm font-bold text-slate-900">{g.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{g.summary}</p>
              <p className="mt-2 text-xs text-slate-700">
                <strong>Food Examples:</strong> {g.indianDietExamples}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Dietary recommendations are supportive nutrition guidance only and do
            not replace individualized medical nutrition therapy from a pediatrician.
          </span>
        </div>
      </section>
    </div>
  );
}
