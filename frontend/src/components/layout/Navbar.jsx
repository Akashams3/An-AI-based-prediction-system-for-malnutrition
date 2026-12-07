import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Menu,
  HeartPulse,
  User,
  AlertTriangle,
  LogOut,
} from 'lucide-react';
import SearchBar from '../common/SearchBar';
import { useAuth } from '../../context/AuthContext';
import { getAdminAlerts } from '../../services/adminService';

/**
 * Top navigation bar for the Admin Dashboard fetching live alerts from MySQL.
 */
export default function Navbar({ onMenuClick }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [pendingAlerts, setPendingAlerts] = useState([]);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    let cancelled = false;
    getAdminAlerts({ status: 'Pending Review', limit: 5 })
      .then((items) => {
        if (!cancelled) setPendingAlerts(items);
      })
      .catch(() => {
        if (!cancelled) setPendingAlerts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [showNotifications]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (query) => {
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/admin/children?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/admin/children');
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <HeartPulse className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-[#1E3A8A]">NutriGuard AI</span>
        </div>

        <div className="hidden lg:block">
          <h1 className="text-sm font-semibold text-[#1E3A8A]">
            AI-Based Malnutrition Risk Prediction &amp; Early Warning System
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <div className="hidden w-64 md:block xl:w-80">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmit={handleSearchSubmit}
            placeholder="Search child by name or ID..."
            ariaLabel="Search child records"
          />
        </div>

        {/* Notifications bell & popover */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setShowNotifications((prev) => !prev)}
            aria-label="View early warning notifications"
            className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <Bell className="h-4 w-4" />
            {pendingAlerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#DC2626] text-[10px] font-bold text-white">
                {pendingAlerts.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-semibold text-slate-900">
                  Early Warning Alerts
                </span>
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-[#DC2626]">
                  {pendingAlerts.length} pending
                </span>
              </div>

              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                {pendingAlerts.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    No pending alerts in MySQL.
                  </p>
                ) : (
                  pendingAlerts.map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/admin/alerts');
                      }}
                      className="flex w-full items-start gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-slate-50"
                    >
                      <AlertTriangle
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          alert.riskCategory === 'High Risk'
                            ? 'text-[#DC2626]'
                            : 'text-[#F59E0B]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {alert.childName} ({alert.childId})
                        </p>
                        <p className="line-clamp-2 text-[11px] text-slate-500">
                          {alert.reason}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowNotifications(false);
                  navigate('/admin/alerts');
                }}
                className="mt-2 w-full rounded-lg bg-slate-50 py-1.5 text-center text-xs font-medium text-[#2563EB] hover:bg-blue-50"
              >
                View All Alerts
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/settings')}
          className="flex items-center gap-2.5 border-l border-slate-200 pl-3 text-left transition-colors hover:opacity-85 sm:pl-4"
          title="Admin Profile & Settings"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-[#2563EB] ring-1 ring-blue-100">
            <User className="h-4 w-4" />
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-slate-900">
              {user?.fullName || 'Clinical Administrator'}
            </p>
            <p className="text-[11px] text-slate-500">
              {user?.title || 'Pediatric Health Officer'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Sign out"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
