import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  ClipboardCheck,
  History,
  Apple,
  Stethoscope,
  UserCircle,
  HeartPulse,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PARENT_NAV_ITEMS = [
  { label: 'Dashboard', path: '/parent/dashboard', icon: LayoutDashboard },
  { label: 'My Children', path: '/parent/children', icon: Users },
  { label: 'Register Child', path: '/parent/register-child', icon: UserPlus },
  {
    label: 'Nutritional Assessment',
    path: '/parent/assessment',
    icon: ClipboardCheck,
  },
  { label: 'Assessment History', path: '/parent/history', icon: History },
  {
    label: 'Risk & Diet Guidance',
    path: '/parent/guidance',
    icon: Apple,
  },
  {
    label: 'Specialist Care',
    path: '/parent/specialist-care',
    icon: Stethoscope,
  },
  { label: 'My Profile', path: '/parent/profile', icon: UserCircle },
];

/**
 * Dedicated healthcare portal sidebar for Parent / Guardian accounts.
 */
export default function ParentSidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    onClose();
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-slate-200 bg-[#0F2A56] text-white transition-transform duration-200 ease-in-out lg:static lg:w-64 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-slate-950 shadow-sm">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold text-white">
                NutriGuard AI
              </span>
              <span className="block text-[11px] font-medium text-teal-200">
                Parent / Guardian Portal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          aria-label="Parent Portal Navigation"
        >
          {PARENT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/parent/dashboard'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-500 text-slate-950 shadow-sm font-semibold'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-slate-950' : 'text-teal-300'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Signed-in Parent Footer & Sign Out */}
        <div className="space-y-3 border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="truncate text-xs font-semibold text-white">
              {user?.fullName || 'Parent / Guardian'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-teal-200">
              {user?.email || 'Family Account'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-red-300/50 hover:bg-red-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

