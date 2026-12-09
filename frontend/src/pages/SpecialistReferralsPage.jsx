import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  Plus,
  X,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import {
  createAdminReferral,
  createSpecialist,
  getAdminGroups,
  getAdminReferrals,
} from '../services/adminService';
import { getSpecialists } from '../services/publicService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import SearchBar from '../components/common/SearchBar';
import PaginationBar from '../components/common/PaginationBar';

const PAGE_SIZE = 6;

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Scheduled: 'bg-blue-50 text-[#2563EB] border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

const PRIORITY_BADGE = {
  Urgent: 'bg-red-50 text-[#DC2626]',
  Priority: 'bg-amber-50 text-amber-800',
  Routine: 'bg-slate-100 text-slate-700',
};

/**
 * Dedicated NRC & Specialist Referrals management page for Admin.
 */
export default function SpecialistReferralsPage() {
  const [referrals, setReferrals] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [groups, setGroups] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [refSearch, setRefSearch] = useState('');
  const [refPage, setRefPage] = useState(1);
  const [centerSearch, setCenterSearch] = useState('');
  const [centerPage, setCenterPage] = useState(1);
  const [activeTab, setActiveTab] = useState('referrals');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Create Referral Modal
  const [showRefModal, setShowRefModal] = useState(false);
  const [refForm, setRefForm] = useState({
    group_assessment_id: '',
    specialist_id: '',
    priority: 'Priority',
    reason: '',
    recommended_timeframe: '',
  });
  const [creatingRef, setCreatingRef] = useState(false);

  // Add Center / Specialist Modal
  const [showSpecModal, setShowSpecModal] = useState(false);
  const [specForm, setSpecForm] = useState({
    name: '',
    specialty: '',
    facility_name: '',
    phone: '',
    email: '',
    address: '',
    availability: '',
  });
  const [creatingSpec, setCreatingSpec] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [refList, specList, grpList] = await Promise.all([
        getAdminReferrals(),
        getSpecialists(),
        getAdminGroups(),
      ]);
      setReferrals(refList);
      setSpecialists(specList);
      setGroups(grpList);
      if (!refForm.group_assessment_id && grpList.length > 0) {
        setRefForm((prev) => ({ ...prev, group_assessment_id: grpList[0].id }));
      }
      if (!refForm.specialist_id && specList.length > 0) {
        setRefForm((prev) => ({ ...prev, specialist_id: String(specList[0].id) }));
      }
    } catch (err) {
      setError(err.message || 'Unable to load referrals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    if (!refForm.group_assessment_id || !refForm.reason.trim()) return;
    setCreatingRef(true);
    setError('');
    try {
      await createAdminReferral({
        group_assessment_id: refForm.group_assessment_id,
        specialist_id: refForm.specialist_id ? Number(refForm.specialist_id) : null,
        priority: refForm.priority,
        reason: refForm.reason.trim(),
        recommended_timeframe: refForm.recommended_timeframe.trim() || null,
      });
      setShowRefModal(false);
      setRefForm((prev) => ({
        ...prev,
        reason: '',
        recommended_timeframe: '',
      }));
      setSuccessMsg('NRC / Specialist referral created.');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingRef(false);
    }
  };

  const handleStatusChange = async (referralCode, nextStatus) => {
    try {
      await updateAdminReferralStatus(referralCode, nextStatus);
      setSuccessMsg(`Referral ${referralCode} marked as ${nextStatus}.`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateSpecialist = async (e) => {
    e.preventDefault();
    setCreatingSpec(true);
    setError('');
    try {
      await createSpecialist(specForm);
      setShowSpecModal(false);
      setSpecForm({
        name: '',
        specialty: '',
        facility_name: '',
        phone: '',
        email: '',
        address: '',
        availability: '',
      });
      setSuccessMsg('New NRC / Specialist center added.');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingSpec(false);
    }
  };

  const filteredReferrals = useMemo(() => {
    const q = refSearch.trim().toLowerCase();
    return referrals.filter((r) => {
      const cStatus = r.coordinatorStatus || 'Pending';
      if (statusFilter !== 'All' && cStatus !== statusFilter) return false;
      if (priorityFilter !== 'All' && r.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        (r.id || '').toLowerCase().includes(q) ||
        (r.groupName || '').toLowerCase().includes(q) ||
        (r.groupAssessmentId || '').toLowerCase().includes(q) ||
        (r.reason || '').toLowerCase().includes(q) ||
        (r.specialist?.name || '').toLowerCase().includes(q)
      );
    });
  }, [referrals, statusFilter, priorityFilter, refSearch]);

  const filteredCenters = useMemo(() => {
    const q = centerSearch.trim().toLowerCase();
    return specialists.filter((s) => {
      if (!q) return true;
      return (
        (s.name || '').toLowerCase().includes(q) ||
        (s.specialty || '').toLowerCase().includes(q) ||
        (s.facilityName || '').toLowerCase().includes(q) ||
        (s.address || '').toLowerCase().includes(q)
      );
    });
  }, [specialists, centerSearch]);

  useEffect(() => { setRefPage(1); }, [statusFilter, priorityFilter, refSearch]);
  useEffect(() => { setCenterPage(1); }, [centerSearch]);

  const refTotalPages = Math.max(1, Math.ceil(filteredReferrals.length / PAGE_SIZE));
  const pagedReferrals = filteredReferrals.slice((refPage - 1) * PAGE_SIZE, refPage * PAGE_SIZE);

  const centerTotalPages = Math.max(1, Math.ceil(filteredCenters.length / PAGE_SIZE));
  const pagedCenters = filteredCenters.slice((centerPage - 1) * PAGE_SIZE, centerPage * PAGE_SIZE);

  if (loading) {
    return <LoadingSpinner message="Loading NRC and specialist referrals..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            NRC / Specialist Referrals
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create and track Nutrition Rehabilitation Center (NRC) and pediatric
            referrals for assessed groups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowSpecModal(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Building2 className="h-4 w-4 text-[#2563EB]" />
            Add NRC / Center
          </button>
          <button
            type="button"
            onClick={() => setShowRefModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1E3A8A]"
          >
            <Plus className="h-4 w-4" />
            Create Referral
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && <ErrorMessage title="Referral Error" message={error} onRetry={loadData} />}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Total Referrals</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{referrals.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Pending</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {referrals.filter((r) => (r.coordinatorStatus || 'Pending') === 'Pending').length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Received</p>
          <p className="mt-1 text-2xl font-bold text-[#2563EB]">
            {referrals.filter((r) => r.coordinatorStatus === 'Received').length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Evaluated</p>
          <p className="mt-1 text-2xl font-bold text-[#16A34A]">
            {referrals.filter((r) => r.coordinatorStatus === 'Evaluated').length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('referrals')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'referrals'
              ? 'bg-[#2563EB] text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Stethoscope className="h-4 w-4" />
          Specialist &amp; NRC Referrals ({referrals.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('centers')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'centers'
              ? 'bg-[#1E3A8A] text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Building2 className="h-4 w-4" />
          Approved NRC &amp; Specialist Centers ({specialists.length})
        </button>
      </div>

      {/* Tab 1: Referrals List */}
      {activeTab === 'referrals' && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-base font-semibold text-slate-900">
                Active &amp; Evaluated Referrals ({filteredReferrals.length})
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SearchBar
                value={refSearch}
                onChange={setRefSearch}
                placeholder="Search referral, district, or center..."
              />
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="All">All Priorities</option>
                <option value="Urgent">Urgent</option>
                <option value="Priority">Priority</option>
                <option value="Routine">Routine</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="All">All Coordinator Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Received">Received</option>
                <option value="Evaluated">Evaluated</option>
              </select>
            </div>
          </div>

          {pagedReferrals.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
              No referrals found. Click <strong>Create Referral</strong> above to
              refer a group report to an NRC or pediatric center.
            </div>
          ) : (
            <div className="space-y-3">
              {pagedReferrals.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{r.id}</span>
                    <Link
                      to={`/admin/children/${r.groupAssessmentId}`}
                      className="text-sm font-semibold text-[#1E3A8A] hover:underline"
                    >
                      {r.groupName} ({r.groupAssessmentId})
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        PRIORITY_BADGE[r.priority] || PRIORITY_BADGE.Routine
                      }`}
                    >
                      {r.priority}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[r.status] || STATUS_BADGE.Pending
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700">{r.reason}</p>

                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                    {r.specialist && (
                      <span className="font-medium text-teal-800">
                        Center: {r.specialist.name} ({r.specialist.facilityName})
                      </span>
                    )}
                    {r.recommendedTimeframe && (
                      <span>Timeframe: {r.recommendedTimeframe}</span>
                    )}
                    <span>Created: {r.createdAt?.slice(0, 10)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      r.coordinatorStatus === 'Evaluated'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.coordinatorStatus === 'Received'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    Coordinator: {r.coordinatorStatus || 'Pending'}
                  </span>
                </div>
              </div>
              ))}
            </div>
          )}

          <PaginationBar
            page={refPage}
            totalPages={refTotalPages}
            totalItems={filteredReferrals.length}
            pageSize={PAGE_SIZE}
            onPageChange={setRefPage}
          />
        </section>
      )}

      {/* Tab 2: Approved NRC / Specialist Centers */}
      {activeTab === 'centers' && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-base font-semibold text-slate-900">
              Approved NRC &amp; Specialist Centers ({filteredCenters.length})
            </h3>
            <SearchBar
              value={centerSearch}
              onChange={setCenterSearch}
              placeholder="Search doctor, specialty, or facility..."
            />
          </div>
          {pagedCenters.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
              No specialist centers matched your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pagedCenters.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs space-y-1.5"
            >
              <p className="text-sm font-bold text-[#0F2A56]">{s.name}</p>
              <p className="font-medium text-teal-700">{s.specialty}</p>
              <p className="text-slate-700">{s.facilityName}</p>
              {s.phone && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-teal-700" /> {s.phone}
                </p>
              )}
              {s.email && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-teal-700" /> {s.email}
                </p>
              )}
              {s.address && (
                <p className="flex items-center gap-1.5 text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" /> {s.address}
                </p>
              )}
              {s.availability && (
                <p className="text-[11px] text-slate-500">Hours: {s.availability}</p>
              )}
            </div>
              ))}
            </div>
          )}

          <PaginationBar
            page={centerPage}
            totalPages={centerTotalPages}
            totalItems={filteredCenters.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCenterPage}
          />
        </section>
      )}

      {/* Create Referral Modal */}
      {showRefModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Create NRC / Specialist Referral
              </h3>
              <button
                type="button"
                onClick={() => setShowRefModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {groups.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                No group reports exist yet. Run a prediction from New Group Prediction first.
              </p>
            ) : (
              <form onSubmit={handleCreateReferral} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Group Report <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={refForm.group_assessment_id}
                    onChange={(e) =>
                      setRefForm({ ...refForm, group_assessment_id: e.target.value })
                    }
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
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    NRC / Specialist Center
                  </label>
                  <select
                    value={refForm.specialist_id}
                    onChange={(e) =>
                      setRefForm({ ...refForm, specialist_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">General Pediatric Referral</option>
                    {specialists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {s.facilityName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Priority
                    </label>
                    <select
                      value={refForm.priority}
                      onChange={(e) =>
                        setRefForm({ ...refForm, priority: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Routine">Routine</option>
                      <option value="Priority">Priority</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Timeframe
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Within 7 days"
                      value={refForm.recommended_timeframe}
                      onChange={(e) =>
                        setRefForm({
                          ...refForm,
                          recommended_timeframe: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Referral Reason <span className="text-[#DC2626]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Reason for referral and clinical action needed..."
                    value={refForm.reason}
                    onChange={(e) =>
                      setRefForm({ ...refForm, reason: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRefModal(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingRef}
                    className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60"
                  >
                    {creatingRef ? 'Saving...' : 'Create Referral'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add Center Modal */}
      {showSpecModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Add NRC / Specialist Center
              </h3>
              <button
                type="button"
                onClick={() => setShowSpecModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSpecialist} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Center / Doctor Name"
                value={specForm.name}
                onChange={(e) => setSpecForm({ ...specForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Specialty (e.g. Pediatric Nutrition)"
                value={specForm.specialty}
                onChange={(e) =>
                  setSpecForm({ ...specForm, specialty: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Facility / Hospital Name"
                value={specForm.facility_name}
                onChange={(e) =>
                  setSpecForm({ ...specForm, facility_name: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Phone"
                  value={specForm.phone}
                  onChange={(e) =>
                    setSpecForm({ ...specForm, phone: e.target.value })
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={specForm.email}
                  onChange={(e) =>
                    setSpecForm({ ...specForm, email: e.target.value })
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Address"
                value={specForm.address}
                onChange={(e) =>
                  setSpecForm({ ...specForm, address: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Availability (e.g. Mon-Sat, 9 AM - 4 PM)"
                value={specForm.availability}
                onChange={(e) =>
                  setSpecForm({ ...specForm, availability: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSpecModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingSpec}
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
                >
                  {creatingSpec ? 'Saving...' : 'Add Center'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
