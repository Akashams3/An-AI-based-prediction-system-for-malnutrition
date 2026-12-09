import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  Send,
  Trash2,
  AlertTriangle,
  MapPin,
} from 'lucide-react';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  getAdminNotifications,
  createAdminNotification,
  deleteAdminNotification,
} from '../services/adminService';
import { getDistrictStates, getDistricts } from '../services/publicService';

const QUICK_TEMPLATES = [
  {
    title: 'Assessment Request',
    message: 'Do this assessment and report it',
    priority: 'Normal',
  },
  {
    title: 'Urgent High-Risk Follow-Up',
    message: 'Urgent: Conduct a community nutrition assessment for your district and report it immediately.',
    priority: 'Urgent',
  },
  {
    title: 'Weekly Screening Update',
    message: 'Please run the weekly group malnutrition assessment and submit the updated report.',
    priority: 'High',
  },
];

export default function AdminNotificationsPage() {
  const [items, setItems] = useState([]);
  const [coordinatorRegions, setCoordinatorRegions] = useState([]);
  const [states, setStates] = useState([]);
  const [availableDistricts, setAvailableDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [form, setForm] = useState({
    title: 'Assessment Request',
    message: 'Do this assessment and report it',
    targetScope: 'specific',
    target_state: '',
    target_district: '',
    priority: 'Normal',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [notifData, stateList] = await Promise.all([
        getAdminNotifications(),
        getDistrictStates(),
      ]);
      setItems(notifData.items || []);
      setCoordinatorRegions(notifData.coordinatorRegions || []);
      setStates(stateList || []);
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!form.target_state) {
      setAvailableDistricts([]);
      return;
    }
    getDistricts({ state: form.target_state, page_size: 200 })
      .then((list) => {
        const names = [...new Set((list || []).map((d) => d.districtName).filter(Boolean))].sort();
        setAvailableDistricts(names);
      })
      .catch(() => setAvailableDistricts([]));
  }, [form.target_state]);

  const handleStateChange = (stateName) => {
    setForm((prev) => ({
      ...prev,
      target_state: stateName,
      target_district: '',
    }));
  };

  const applyTemplate = (tpl) => {
    setForm((prev) => ({
      ...prev,
      title: tpl.title,
      message: tpl.message,
      priority: tpl.priority,
    }));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (form.targetScope === 'specific' && (!form.target_state || !form.target_district)) {
      setError('Please select a State and District, or choose All Coordinators.');
      return;
    }

    setSending(true);
    try {
      const payload = {
        title: form.title,
        message: form.message,
        priority: form.priority,
        target_state: form.targetScope === 'specific' ? form.target_state : null,
        target_district: form.targetScope === 'specific' ? form.target_district : null,
      };
      const created = await createAdminNotification(payload);
      setItems((prev) => [created, ...prev]);
      setSuccessMsg(`Notification ${created.id} sent to Coordinator.`);
    } catch (err) {
      setError(err.message || 'Failed to send notification.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (code) => {
    setError('');
    setSuccessMsg('');
    try {
      await deleteAdminNotification(code);
      setItems((prev) => prev.filter((item) => item.id !== code));
    } catch (err) {
      setError(err.message || 'Failed to delete notification.');
    }
  };

  const filteredItems = useMemo(() => {
    if (statusFilter === 'All') return items;
    return items.filter((n) => n.status === statusFilter);
  }, [items, statusFilter]);

  const pendingCount = items.filter((n) => n.status === 'Pending').length;
  const reportedCount = items.filter((n) => n.status === 'Reported').length;

  if (loading) return <LoadingSpinner message="Loading coordinator notifications..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Coordinator Notifications
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Send assessment instructions to State &amp; District Coordinators and monitor when they are reported.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-amber-700 ring-1 ring-amber-200">
            <Clock className="h-3.5 w-3.5" />
            {pendingCount} Pending
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {reportedCount} Reported
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Send Notification Form */}
        <form
          onSubmit={handleSend}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2"
        >
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-semibold text-slate-900">
              Send Directive to Coordinator
            </h3>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-500">
              Quick Templates
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.title}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#2563EB]"
                >
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Target Audience
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, targetScope: 'specific' }))}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  form.targetScope === 'specific'
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Specific District
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, targetScope: 'all' }))}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  form.targetScope === 'all'
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                All Coordinators
              </button>
            </div>
          </div>

          {form.targetScope === 'specific' && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              {coordinatorRegions.length > 0 && (
                <div>
                  <p className="mb-1 text-[11px] font-medium text-slate-500">
                    Active Coordinator Regions:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {coordinatorRegions.map((reg) => (
                      <button
                        key={`${reg.stateName}-${reg.districtName}`}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            target_state: reg.stateName,
                            target_district: reg.districtName,
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 hover:ring-blue-400"
                      >
                        <MapPin className="h-3 w-3 text-[#2563EB]" />
                        {reg.districtName} ({reg.stateName})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  State / UT
                </label>
                <select
                  value={form.target_state}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
                  required
                >
                  <option value="">Select State / UT</option>
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  District
                </label>
                <select
                  value={form.target_district}
                  onChange={(e) => setForm((p) => ({ ...p, target_district: e.target.value }))}
                  disabled={!form.target_state}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB] disabled:bg-slate-100"
                  required
                >
                  <option value="">
                    {form.target_state ? 'Select District' : 'Select a State first'}
                  </option>
                  {availableDistricts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Notification Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Assessment Request"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Instruction / Message
            </label>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Do this assessment and report it"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Priority
            </label>
            <select
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
            >
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {sending ? 'Sending...' : 'Send Notification'}
          </button>
        </form>

        {/* Sent Notifications List */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Sent Notifications ({filteredItems.length})
            </h3>
            <div className="flex gap-1.5">
              {['All', 'Pending', 'Reported'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    statusFilter === tab
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              No notifications sent yet. Use the form to send an assessment directive to a Coordinator.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#2563EB]">
                          {n.id}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {n.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            n.priority === 'Urgent'
                              ? 'bg-red-100 text-red-700'
                              : n.priority === 'High'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {n.priority}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            n.status === 'Reported'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {n.status === 'Reported' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {n.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        Target:{' '}
                        <span className="text-slate-700">
                          {n.isGlobal
                            ? 'All Coordinators'
                            : `${n.targetDistrict}, ${n.targetState}`}
                        </span>{' '}
                        • Sent {n.createdAt ? n.createdAt.slice(0, 10) : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(n.id)}
                      title="Delete notification"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-2 rounded-lg bg-white p-2.5 text-sm text-slate-700 ring-1 ring-slate-200/70">
                    {n.message}
                  </p>

                  {n.status === 'Reported' && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
                      <div>
                        <span className="font-semibold">Reported by Coordinator</span>
                        {n.reportedAt ? ` on ${n.reportedAt.slice(0, 10)}` : ''}
                        {n.coordinatorReply && (
                          <p className="mt-0.5 text-emerald-800">
                            Reply: {n.coordinatorReply}
                          </p>
                        )}
                      </div>
                      {n.reportedAssessmentCode && (
                        <Link
                          to={`/admin/children/${n.reportedAssessmentCode}`}
                          className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 font-semibold text-[#2563EB] ring-1 ring-emerald-300 hover:bg-blue-50"
                        >
                          View Report {n.reportedAssessmentCode}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
