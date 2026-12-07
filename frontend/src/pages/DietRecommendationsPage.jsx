import React, { useEffect, useState } from 'react';
import {
  Apple,
  Plus,
  Trash2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { getDietGuidelines } from '../services/publicService';
import {
  createDietGuideline,
  deleteDietGuideline,
  getAdminDietPlans,
} from '../services/adminService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

/**
 * Diet Recommendations management page backed by MySQL `nutrition_guidelines` & `child_diet_plans`.
 */
export default function DietRecommendationsPage() {
  const [guidelines, setGuidelines] = useState([]);
  const [dietPlans, setDietPlans] = useState([]);
  const [riskFilter, setRiskFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'Protein & Growth',
    target_risk_level: 'All',
    age_group_label: '6-60 months',
    summary: '',
    indian_diet_examples: '',
  });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [gList, pList] = await Promise.all([
        getDietGuidelines(riskFilter !== 'All' ? { risk_level: riskFilter } : {}),
        getAdminDietPlans(),
      ]);
      setGuidelines(gList);
      setDietPlans(pList);
    } catch (err) {
      setError(err.message || 'Unable to load nutrition guidelines.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [riskFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createDietGuideline(form);
      setShowModal(false);
      setForm({
        title: '',
        category: 'Protein & Growth',
        target_risk_level: 'All',
        age_group_label: '6-60 months',
        summary: '',
        indian_diet_examples: '',
      });
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDietGuideline(id);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading nutrition recommendations..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Diet Recommendations
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Database-driven nutrition guidance cards and child-specific meal plans.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="All">All Risk Levels</option>
            <option value="Low Risk">Low Risk</option>
            <option value="Moderate Risk">Moderate Risk</option>
            <option value="High Risk">High Risk</option>
          </select>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E3A8A]"
          >
            <Plus className="h-4 w-4" />
            Add Guideline
          </button>
        </div>
      </div>

      {error && (
        <ErrorMessage title="Error" message={error} onRetry={loadData} />
      )}

      {/* Guidelines Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {guidelines.map((g) => (
          <div
            key={g.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {g.category}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                    {g.targetRiskLevel} • {g.ageGroupLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(g.id)}
                  aria-label={`Delete ${g.title}`}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <h3 className="mt-3 text-base font-bold text-slate-900">{g.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {g.summary}
              </p>
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                <strong>Indian Dietary Examples:</strong> {g.indianDietExamples}
              </div>
            </div>

            <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
              {g.clinicalDisclaimer}
            </p>
          </div>
        ))}
      </div>

      {/* Child-Specific Assigned Plans */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Apple className="h-5 w-5 text-[#16A34A]" />
          <h3 className="text-base font-semibold text-slate-900">
            Child-Specific Diet Plans ({dietPlans.length})
          </h3>
        </div>

        {dietPlans.length === 0 ? (
          <p className="text-xs text-slate-500">
            No child-specific diet plans assigned yet. Open any child profile to
            assign one.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {dietPlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs space-y-1"
              >
                <p className="font-bold text-slate-900">
                  {plan.childName} ({plan.childId}) • Source: {plan.source.toUpperCase()}
                </p>
                <p><strong>Protein:</strong> {plan.proteinGuidance || '—'}</p>
                <p><strong>Micronutrients:</strong> {plan.micronutrientGuidance || '—'}</p>
                <p><strong>Meal Frequency:</strong> {plan.mealFrequencyGuidance || '—'}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <span>
          Clinical Disclaimer: Nutritional guidelines are supportive educational
          resources and do not replace individualized medical therapy.
        </span>
      </div>

      {/* Add Guideline Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Add Nutrition Guideline
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Guideline Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <select
                  value={form.target_risk_level}
                  onChange={(e) => setForm({ ...form, target_risk_level: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="All">All Risk</option>
                  <option value="Low Risk">Low Risk</option>
                  <option value="Moderate Risk">Moderate Risk</option>
                  <option value="High Risk">High Risk</option>
                </select>
                <input
                  type="text"
                  placeholder="Age Group"
                  value={form.age_group_label}
                  onChange={(e) => setForm({ ...form, age_group_label: e.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Clinical nutrition summary..."
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                required
                placeholder="Indian dietary food examples..."
                value={form.indian_diet_examples}
                onChange={(e) =>
                  setForm({ ...form, indian_diet_examples: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
                >
                  {saving ? 'Saving...' : 'Save Guideline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
