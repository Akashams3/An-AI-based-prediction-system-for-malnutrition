import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Bell,
  Monitor,
  Info,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getAiStatus,
  getHealthStatus,
  getUserPreferences,
  updateUserPreferences,
} from '../services/publicService';
import LoadingSpinner from '../components/common/LoadingSpinner';

/**
 * Admin Profile & Settings page persisted in MySQL via FastAPI.
 */
export default function SettingsPage() {
  const { user, updateCurrentUserProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    title: user?.title || '',
    facility: user?.facility || '',
    email: user?.email || '',
  });

  const [notifications, setNotifications] = useState({
    highRiskAlerts: true,
    moderateRiskFollowup: true,
    dailySummaryDigest: false,
  });

  const [display, setDisplay] = useState({
    compactTables: false,
    recordsPerPage: '10',
  });

  const [health, setHealth] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getUserPreferences(),
      getHealthStatus().catch(() => null),
      getAiStatus().catch(() => null),
    ])
      .then(([prefs, healthRes, aiRes]) => {
        if (cancelled) return;
        if (prefs) {
          setNotifications({
            highRiskAlerts: Boolean(prefs.highRiskAlerts),
            moderateRiskFollowup: Boolean(prefs.moderateRiskFollowup),
            dailySummaryDigest: Boolean(prefs.dailySummaryDigest),
          });
          setDisplay({
            compactTables: Boolean(prefs.compactTables),
            recordsPerPage: String(prefs.recordsPerPage || '10'),
          });
        }
        setHealth(healthRes);
        setAiStatus(aiRes);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice(false);
    try {
      await updateCurrentUserProfile({
        fullName: profile.fullName,
        title: profile.title,
        facility: profile.facility,
        email: profile.email,
      });
      await updateUserPreferences({
        highRiskAlerts: notifications.highRiskAlerts,
        moderateRiskFollowup: notifications.moderateRiskFollowup,
        dailySummaryDigest: notifications.dailySummaryDigest,
        compactTables: display.compactTables,
        recordsPerPage: Number(display.recordsPerPage),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (loading) {
    return <LoadingSpinner message="Loading administrator settings..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Admin Profile &amp; Settings
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage authenticated administrator profile, alert notifications, and interface preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-[#DC2626] shadow-sm transition-colors hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4" />
          Profile and preferences saved in MySQL.
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <User className="h-5 w-5 text-[#1E3A8A]" />
              <h3 className="text-base font-semibold text-slate-900">Admin Profile</h3>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-[#1E3A8A]">
              Role: Admin
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Full Name
              </label>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Clinical Title
              </label>
              <input
                type="text"
                value={profile.title}
                onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Healthcare Facility
              </label>
              <input
                type="text"
                value={profile.facility}
                onChange={(e) => setProfile({ ...profile, facility: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Email Address
              </label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <Bell className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-base font-semibold text-slate-900">
                Notification Preferences
              </h3>
            </div>

            <div className="space-y-3 text-sm">
              {[
                {
                  key: 'highRiskAlerts',
                  label: 'High-risk immediate warning alerts',
                },
                {
                  key: 'moderateRiskFollowup',
                  label: 'Moderate-risk follow-up reminders',
                },
                {
                  key: 'dailySummaryDigest',
                  label: 'Daily screening summary digest',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 hover:bg-slate-50"
                >
                  <span className="text-slate-700">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={notifications[item.key]}
                    onChange={(e) =>
                      setNotifications({
                        ...notifications,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <Monitor className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-base font-semibold text-slate-900">
                Display Preferences
              </h3>
            </div>

            <div className="space-y-3 text-sm">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 hover:bg-slate-50">
                <span className="text-slate-700">Compact table rows</span>
                <input
                  type="checkbox"
                  checked={display.compactTables}
                  onChange={(e) =>
                    setDisplay({ ...display, compactTables: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                />
              </label>

              <div className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5">
                <span className="text-slate-700">Default table page size</span>
                <select
                  value={display.recordsPerPage}
                  onChange={(e) =>
                    setDisplay({ ...display, recordsPerPage: e.target.value })
                  }
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-sm text-slate-700 focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="10">10 rows</option>
                  <option value="25">25 rows</option>
                  <option value="50">50 rows</option>
                </select>
              </div>
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Info className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-semibold text-slate-900">
              System &amp; Integration Status
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Backend Database</p>
              <p
                className={`mt-0.5 font-semibold ${
                  health?.database === 'connected'
                    ? 'text-[#16A34A]'
                    : 'text-[#DC2626]'
                }`}
              >
                {health?.database === 'connected'
                  ? 'MySQL Connected'
                  : 'Disconnected'}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Configured API Base URL</p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-[#1E3A8A]">
                {import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">AI Inference Module</p>
              <p
                className={`mt-0.5 font-semibold ${
                  aiStatus?.aiConfigured ? 'text-[#16A34A]' : 'text-[#F59E0B]'
                }`}
              >
                {aiStatus?.aiConfigured
                  ? 'Active'
                  : `Pending Configuration (${aiStatus?.pendingAssessmentsCount ?? 0} queued)`}
              </p>
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1E3A8A] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
