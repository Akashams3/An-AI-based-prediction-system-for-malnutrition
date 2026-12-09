import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Apple,
  Plus,
  Trash2,
  ShieldAlert,
  X,
  ClipboardCheck,
  CheckCircle2,
} from 'lucide-react';
import { getDietGuidelines } from '../services/publicService';
import {
  createAdminDietPlan,
  createDietGuideline,
  deleteDietGuideline,
  getAdminDietPlans,
  getAdminGroups,
} from '../services/adminService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import SearchBar from '../components/common/SearchBar';
import PaginationBar from '../components/common/PaginationBar';

const PAGE_SIZE = 6;

export default function DietRecommendationsPage() {
  const [guidelines, setGuidelines] = useState([]);
  const [dietPlans, setDietPlans] = useState([]);
  const [groups, setGroups] = useState([]);
  const [riskFilter, setRiskFilter] = useState('All');
  const [activeTab, setActiveTab] = useState('assigned');
  const [planSearch, setPlanSearch] = useState('');
  const [planStatusFilter, setPlanStatusFilter] = useState('All');
  const [planPage, setPlanPage] = useState(1);
  const [guidelineSearch, setGuidelineSearch] = useState('');
  const [guidelinePage, setGuidelinePage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Add Guideline Modal
  const [showGuidelineModal, setShowGuidelineModal] = useState(false);
  const [guidelineForm, setGuidelineForm] = useState({
    title: '',
    category: 'Protein & Growth',
    target_risk_level: 'All',
    age_group_label: '6-60 months',
    summary: '',
    indian_diet_examples: '',
  });
  const [savingGuideline, setSavingGuideline] = useState(false);

  // Assign Diet Plan (multi-select Community Nutrition Guidelines)
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState('');
  const [selectedGuidelineIds, setSelectedGuidelineIds] = useState([]);
  const [customNotes, setCustomNotes] = useState('');
  const [savingPlan, setSavingPlan] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [gList, pList, grpList] = await Promise.all([
        getDietGuidelines(riskFilter !== 'All' ? { risk_level: riskFilter } : {}),
        getAdminDietPlans(),
        getAdminGroups(),
      ]);
      setGuidelines(gList);
      setDietPlans(pList);
      setGroups(grpList);
      if (!selectedReportId && grpList.length > 0) {
        setSelectedReportId(grpList[0].id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load nutrition recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [riskFilter]);

  const toggleGuidelineSelection = (id) => {
    setSelectedGuidelineIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateGuideline = async (e) => {
    e.preventDefault();
    setSavingGuideline(true);
    setError('');
    try {
      const created = await createDietGuideline(guidelineForm);
      setShowGuidelineModal(false);
      setGuidelineForm({
        title: '',
        category: 'Protein & Growth',
        target_risk_level: 'All',
        age_group_label: '6-60 months',
        summary: '',
        indian_diet_examples: '',
      });
      if (created?.id) {
        setSelectedGuidelineIds((prev) => [...prev, created.id]);
      }
      setSuccessMsg('New Community Nutrition Guideline created.');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingGuideline(false);
    }
  };

  const handleAssignDietPlan = async (e) => {
    e.preventDefault();
    if (!selectedReportId) {
      setError('Please select a group report.');
      return;
    }
    if (selectedGuidelineIds.length === 0 && !customNotes.trim()) {
      setError('Please select at least one Community Nutrition Guideline.');
      return;
    }
    setSavingPlan(true);
    setError('');
    try {
      await createAdminDietPlan({
        group_assessment_id: selectedReportId,
        guideline_ids: selectedGuidelineIds,
        custom_notes: customNotes.trim() || null,
      });
      setShowAssignModal(false);
      setSelectedGuidelineIds([]);
      setCustomNotes('');
      setSuccessMsg('Selected guidelines assigned to the group report.');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeleteGuideline = async (id) => {
    try {
      await deleteDietGuideline(id);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredPlans = useMemo(() => {
    const q = planSearch.trim().toLowerCase();
    return dietPlans.filter((p) => {
      const cStatus = p.coordinatorStatus || 'Pending';
      if (planStatusFilter !== 'All' && cStatus !== planStatusFilter) return false;
      if (!q) return true;
      return (
        (p.groupName || '').toLowerCase().includes(q) ||
        (p.groupAssessmentId || '').toLowerCase().includes(q) ||
        (p.customNotes || '').toLowerCase().includes(q)
      );
    });
  }, [dietPlans, planSearch, planStatusFilter]);

  const filteredGuidelines = useMemo(() => {
    const q = guidelineSearch.trim().toLowerCase();
    return guidelines.filter((g) => {
      if (!q) return true;
      return (
        (g.title || '').toLowerCase().includes(q) ||
        (g.category || '').toLowerCase().includes(q) ||
        (g.summary || '').toLowerCase().includes(q)
      );
    });
  }, [guidelines, guidelineSearch]);

  useEffect(() => { setPlanPage(1); }, [planSearch, planStatusFilter]);
  useEffect(() => { setGuidelinePage(1); }, [guidelineSearch, riskFilter]);

  const planTotalPages = Math.max(1, Math.ceil(filteredPlans.length / PAGE_SIZE));
  const pagedPlans = filteredPlans.slice((planPage - 1) * PAGE_SIZE, planPage * PAGE_SIZE);

  const guidelineTotalPages = Math.max(1, Math.ceil(filteredGuidelines.length / PAGE_SIZE));
  const pagedGuidelines = filteredGuidelines.slice((guidelinePage - 1) * PAGE_SIZE, guidelinePage * PAGE_SIZE);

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
            Multi-select Community Nutrition Guidelines to assign to specific group reports, or create new guidelines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAssignModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700"
          >
            <ClipboardCheck className="h-4 w-4" />
            Assign Diet to Report
          </button>

          <button
            type="button"
            onClick={() => setShowGuidelineModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1E3A8A]"
          >
            <Plus className="h-4 w-4" />
            Add Guideline
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && <ErrorMessage title="Error" message={error} onRetry={loadData} />}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('assigned')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'assigned'
              ? 'bg-[#16A34A] text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          Assigned Diet Plans ({dietPlans.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('guidelines')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'guidelines'
              ? 'bg-[#1E3A8A] text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Apple className="h-4 w-4" />
          Community Nutrition Guidelines ({guidelines.length})
        </button>
      </div>

      {/* Tab 1: Assigned Diet Plans by Report */}
      {activeTab === 'assigned' && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Apple className="h-5 w-5 text-[#16A34A]" />
              <h3 className="text-base font-semibold text-slate-900">
                Assigned Diet Plans by Report ({filteredPlans.length})
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SearchBar
                value={planSearch}
                onChange={setPlanSearch}
                placeholder="Search report or district..."
              />
              <select
                value={planStatusFilter}
                onChange={(e) => setPlanStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="All">All Coordinator Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Received">Received</option>
                <option value="Evaluated">Evaluated</option>
              </select>
            </div>
          </div>

          {pagedPlans.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No assigned diet plans match your filters. Click{' '}
              <strong>Assign Diet to Report</strong> above to assign guidelines.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pagedPlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2">
                  <Link
                    to={`/admin/children/${plan.groupAssessmentId}`}
                    className="text-sm font-bold text-[#1E3A8A] hover:underline"
                  >
                    {plan.groupName} ({plan.groupAssessmentId})
                  </Link>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        plan.coordinatorStatus === 'Evaluated'
                          ? 'bg-emerald-100 text-emerald-800'
                          : plan.coordinatorStatus === 'Received'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Coordinator: {plan.coordinatorStatus || 'Pending'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {plan.createdAt?.slice(0, 10)}
                    </span>
                  </div>
                </div>

                {plan.selectedGuidelines?.length > 0 && (
                  <div className="space-y-1.5">
                    {plan.selectedGuidelines.map((g) => (
                      <div key={g.id} className="rounded-md bg-white p-2.5 border border-emerald-100">
                        <p className="font-semibold text-slate-900">
                          {g.title}{' '}
                          <span className="text-[10px] font-medium text-emerald-700">
                            ({g.category})
                          </span>
                        </p>
                        <p className="mt-0.5 text-slate-600">{g.summary}</p>
                        <p className="mt-0.5 text-slate-700">
                          <strong>Foods:</strong> {g.indianDietExamples}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {plan.proteinGuidance && (
                  <p><strong>Protein:</strong> {plan.proteinGuidance}</p>
                )}
                {plan.micronutrientGuidance && (
                  <p><strong>Micronutrients:</strong> {plan.micronutrientGuidance}</p>
                )}
                {plan.mealFrequencyGuidance && (
                  <p><strong>Meal Frequency:</strong> {plan.mealFrequencyGuidance}</p>
                )}
                {plan.customNotes && (
                  <p className="text-slate-700"><strong>Notes:</strong> {plan.customNotes}</p>
                )}
              </div>
              ))}
            </div>
          )}

          <PaginationBar
            page={planPage}
            totalPages={planTotalPages}
            totalItems={filteredPlans.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPlanPage}
          />
        </section>
      )}

      {/* Tab 2: Community Nutrition Guidelines */}
      {activeTab === 'guidelines' && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-base font-semibold text-slate-900">
              Community Nutrition Guidelines ({filteredGuidelines.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <SearchBar
                value={guidelineSearch}
                onChange={setGuidelineSearch}
                placeholder="Search guidelines..."
              />
              <select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="All">All Risk Levels</option>
                <option value="Low Risk">Low Risk</option>
                <option value="Moderate Risk">Moderate Risk</option>
                <option value="High Risk">High Risk</option>
              </select>
            </div>
          </div>

          {pagedGuidelines.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No guidelines matched your search or risk filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {pagedGuidelines.map((g) => (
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
                    onClick={() => handleDeleteGuideline(g.id)}
                    aria-label={`Delete ${g.title}`}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <h4 className="mt-3 text-base font-bold text-slate-900">{g.title}</h4>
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
          )}

          <PaginationBar
            page={guidelinePage}
            totalPages={guidelineTotalPages}
            totalItems={filteredGuidelines.length}
            pageSize={PAGE_SIZE}
            onPageChange={setGuidelinePage}
          />
        </section>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <span>
          Clinical Disclaimer: Nutritional guidelines are supportive educational
          resources and do not replace individualized medical therapy.
        </span>
      </div>

      {/* Assign Diet Plan Modal (Multi-Select Guidelines) */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Assign Community Nutrition Guidelines to Report
              </h3>
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {groups.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                No group prediction reports exist yet. Create one from New Group Prediction first.
              </p>
            ) : (
              <form onSubmit={handleAssignDietPlan} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Select Group Report <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={selectedReportId}
                    onChange={(e) => setSelectedReportId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.groupName} ({g.id}) — {g.riskStatus}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Select Community Nutrition Guidelines (Multi-Select){' '}
                      <span className="text-[#DC2626]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowGuidelineModal(true)}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      + Create New Guideline
                    </button>
                  </div>

                  <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
                    {guidelines.map((g) => {
                      const checked = selectedGuidelineIds.includes(g.id);
                      return (
                        <label
                          key={g.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-xs transition-colors ${
                            checked
                              ? 'border-emerald-300 bg-emerald-50/70'
                              : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleGuidelineSelection(g.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#16A34A]"
                          />
                          <div className="flex-1">
                            <p className="font-bold text-slate-900">
                              {g.title}{' '}
                              <span className="font-medium text-emerald-700">
                                ({g.category} • {g.targetRiskLevel})
                              </span>
                            </p>
                            <p className="mt-0.5 text-slate-600">{g.summary}</p>
                            <p className="mt-0.5 text-slate-700">
                              <strong>Foods:</strong> {g.indianDietExamples}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Additional Notes (optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Optional notes for the regional coordinator..."
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAssignModal(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPlan}
                    className="rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {savingPlan ? 'Assigning...' : 'Assign Selected Guidelines'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add Guideline Modal */}
      {showGuidelineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Add Nutrition Guideline
              </h3>
              <button
                type="button"
                onClick={() => setShowGuidelineModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGuideline} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Guideline Title"
                value={guidelineForm.title}
                onChange={(e) =>
                  setGuidelineForm({ ...guidelineForm, title: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Category"
                  value={guidelineForm.category}
                  onChange={(e) =>
                    setGuidelineForm({ ...guidelineForm, category: e.target.value })
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <select
                  value={guidelineForm.target_risk_level}
                  onChange={(e) =>
                    setGuidelineForm({
                      ...guidelineForm,
                      target_risk_level: e.target.value,
                    })
                  }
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
                  value={guidelineForm.age_group_label}
                  onChange={(e) =>
                    setGuidelineForm({
                      ...guidelineForm,
                      age_group_label: e.target.value,
                    })
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Clinical nutrition summary..."
                value={guidelineForm.summary}
                onChange={(e) =>
                  setGuidelineForm({ ...guidelineForm, summary: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                required
                placeholder="Indian dietary food examples..."
                value={guidelineForm.indian_diet_examples}
                onChange={(e) =>
                  setGuidelineForm({
                    ...guidelineForm,
                    indian_diet_examples: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGuidelineModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGuideline}
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
                >
                  {savingGuideline ? 'Saving...' : 'Save Guideline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
