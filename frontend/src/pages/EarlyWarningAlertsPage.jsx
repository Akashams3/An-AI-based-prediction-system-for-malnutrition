import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Plus, X } from 'lucide-react';
import {
  createAdminAlert,
  getAdminAlerts,
  getAdminGroups,
} from '../services/adminService';
import AlertCard from '../components/common/AlertCard';
import SearchBar from '../components/common/SearchBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import PaginationBar from '../components/common/PaginationBar';

const PAGE_SIZE = 6;

export default function EarlyWarningAlertsPage() {
  const navigate = useNavigate();

  const [alerts, setAlerts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [activeTab, setActiveTab] = useState('active');
  const [page, setPage] = useState(1);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAlert, setNewAlert] = useState({
    group_assessment_id: '',
    risk_category: 'High Risk',
    reason: '',
    recommended_action: '',
  });
  const [creating, setCreating] = useState(false);

  const loadAlerts = async () => {
    setLoading(true);
    setError('');
    try {
      const [items, groupList] = await Promise.all([
        getAdminAlerts({
          search: search.trim() || undefined,
          risk_category: riskFilter !== 'All' ? riskFilter : undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        }),
        getAdminGroups(),
      ]);
      setAlerts(items);
      setGroups(groupList);
      if (!newAlert.group_assessment_id && groupList[0]) {
        setNewAlert((prev) => ({ ...prev, group_assessment_id: groupList[0].id }));
      }
    } catch (err) {
      setError(err.message || 'Unable to load alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadAlerts, 200);
    return () => clearTimeout(timer);
  }, [search, riskFilter, dateFrom, dateTo]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, search, riskFilter, statusFilter, dateFrom, dateTo]);

  const activeAlerts = useMemo(
    () => alerts.filter((a) => (a.coordinatorStatus || 'Pending') !== 'Evaluated'),
    [alerts]
  );
  const evaluatedAlerts = useMemo(
    () => alerts.filter((a) => a.coordinatorStatus === 'Evaluated'),
    [alerts]
  );

  const tabAlerts = useMemo(() => {
    const base = activeTab === 'active' ? activeAlerts : evaluatedAlerts;
    if (statusFilter === 'All') return base;
    return base.filter((a) => (a.coordinatorStatus || 'Pending') === statusFilter);
  }, [activeTab, activeAlerts, evaluatedAlerts, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(tabAlerts.length / PAGE_SIZE));
  const pagedAlerts = tabAlerts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!newAlert.group_assessment_id || !newAlert.reason.trim()) return;
    setCreating(true);
    try {
      await createAdminAlert(newAlert);
      setShowCreateModal(false);
      setNewAlert({
        group_assessment_id: groups[0]?.id || '',
        risk_category: 'High Risk',
        reason: '',
        recommended_action: '',
      });
      loadAlerts();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Early Warning Alerts
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Regional malnutrition prevalence alerts requiring clinical or public-health review.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700"
        >
          <Plus className="h-4 w-4" />
          Flag Regional Alert
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab('active');
            setStatusFilter('All');
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'active'
              ? 'bg-[#DC2626] text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Pending / Received Alerts ({activeAlerts.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('evaluated');
            setStatusFilter('All');
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'evaluated'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Evaluated by Coordinator ({evaluatedAlerts.length})
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search group or reason..." />
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        >
          <option value="All">All Severities</option>
          <option value="High Risk">High Risk</option>
          <option value="Moderate Risk">Moderate Risk</option>
          <option value="Low Risk">Low Risk</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Received">Received</option>
          <option value="Evaluated">Evaluated</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        />
      </div>

      {error && <ErrorMessage title="Alerts Error" message={error} onRetry={loadAlerts} />}

      {loading ? (
        <LoadingSpinner message="Loading early warning alerts..." />
      ) : pagedAlerts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-600">
            No early warning alerts match your filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {pagedAlerts.map((alert) => (
              <AlertCard
                key={alert.id}
                alert={{
                  ...alert,
                  childName: alert.groupName,
                  childId: alert.groupAssessmentId || alert.stateName,
                }}
                onViewChild={() =>
                  alert.groupAssessmentId &&
                  navigate(`/admin/children/${alert.groupAssessmentId}`)
                }
              />
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 pb-4 shadow-sm">
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalItems={tabAlerts.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Create Regional Alert
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {groups.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                Run at least one group prediction before creating a manual alert.
              </p>
            ) : (
              <form onSubmit={handleCreateAlert} className="mt-4 space-y-4">
                <select
                  value={newAlert.group_assessment_id}
                  onChange={(e) =>
                    setNewAlert({ ...newAlert, group_assessment_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.groupName} ({g.id})
                    </option>
                  ))}
                </select>
                <select
                  value={newAlert.risk_category}
                  onChange={(e) => setNewAlert({ ...newAlert, risk_category: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="High Risk">High Risk</option>
                  <option value="Moderate Risk">Moderate Risk</option>
                  <option value="Low Risk">Low Risk</option>
                </select>
                <textarea
                  rows={3}
                  required
                  value={newAlert.reason}
                  onChange={(e) => setNewAlert({ ...newAlert, reason: e.target.value })}
                  placeholder="Describe prevalence concern..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newAlert.recommended_action}
                  onChange={(e) =>
                    setNewAlert({ ...newAlert, recommended_action: e.target.value })
                  }
                  placeholder="Recommended public-health action"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white"
                  >
                    {creating ? 'Saving...' : 'Create Alert'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
