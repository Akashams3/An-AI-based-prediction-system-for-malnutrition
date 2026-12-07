import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Plus, X } from 'lucide-react';
import {
  createAdminAlert,
  getAdminAlerts,
  getAdminChildren,
  reviewAdminAlert,
} from '../services/adminService';
import AlertCard from '../components/common/AlertCard';
import SearchBar from '../components/common/SearchBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

/**
 * Early Warning Alerts management view backed by MySQL `early_warning_alerts`.
 */
export default function EarlyWarningAlertsPage() {
  const navigate = useNavigate();

  const [alerts, setAlerts] = useState([]);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAlert, setNewAlert] = useState({
    child_id: '',
    risk_category: 'High Risk',
    reason: '',
    recommended_action: '',
  });
  const [creating, setCreating] = useState(false);

  const loadAlerts = async () => {
    setLoading(true);
    setError('');
    try {
      const [items, childList] = await Promise.all([
        getAdminAlerts({
          search: search.trim() || undefined,
          risk_category: riskFilter !== 'All' ? riskFilter : undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        }),
        getAdminChildren(),
      ]);
      setAlerts(items);
      setChildren(childList);
      if (!newAlert.child_id && childList[0]) {
        setNewAlert((prev) => ({ ...prev, child_id: childList[0].id }));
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
  }, [search, riskFilter, statusFilter, dateFrom, dateTo]);

  const handleMarkReviewed = async (alertId) => {
    try {
      await reviewAdminAlert(alertId, { status: 'Reviewed' });
      loadAlerts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!newAlert.child_id || !newAlert.reason.trim()) return;
    setCreating(true);
    try {
      await createAdminAlert(newAlert);
      setShowCreateModal(false);
      setNewAlert({
        child_id: children[0]?.id || '',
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
            Severity and date-filtered clinical warning flags stored in MySQL.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700"
        >
          <Plus className="h-4 w-4" />
          Flag Clinical Alert
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search child or reason..."
        />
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
          <option value="Pending Review">Pending Review</option>
          <option value="Reviewed">Reviewed</option>
          <option value="Resolved">Resolved</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="From date"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="To date"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        />
      </div>

      {error && (
        <ErrorMessage
          title="Alerts Error"
          message={error}
          onRetry={loadAlerts}
        />
      )}

      {loading ? (
        <LoadingSpinner message="Loading early warning alerts..." />
      ) : alerts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-600">
            No early warning alerts match your filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {alerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onViewChild={(childId) => navigate(`/admin/children/${childId}`)}
              onMarkReviewed={handleMarkReviewed}
            />
          ))}
        </div>
      )}

      {/* Manual Clinical Alert Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Create Early Warning Alert
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {children.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                Register at least one child before creating an alert.
              </p>
            ) : (
              <form onSubmit={handleCreateAlert} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Child
                  </label>
                  <select
                    value={newAlert.child_id}
                    onChange={(e) => setNewAlert({ ...newAlert, child_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Severity / Risk Category
                  </label>
                  <select
                    value={newAlert.risk_category}
                    onChange={(e) => setNewAlert({ ...newAlert, risk_category: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="High Risk">High Risk</option>
                    <option value="Moderate Risk">Moderate Risk</option>
                    <option value="Low Risk">Low Risk</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Alert Reason <span className="text-[#DC2626]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={newAlert.reason}
                    onChange={(e) => setNewAlert({ ...newAlert, reason: e.target.value })}
                    placeholder="Describe anthropometric drop or clinical concern..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Recommended Action
                  </label>
                  <input
                    type="text"
                    value={newAlert.recommended_action}
                    onChange={(e) =>
                      setNewAlert({ ...newAlert, recommended_action: e.target.value })
                    }
                    placeholder="e.g. Schedule pediatric clinic consultation within 48 hours"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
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
