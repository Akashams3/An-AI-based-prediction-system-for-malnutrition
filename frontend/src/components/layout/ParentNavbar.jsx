import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, HeartPulse, User, UserPlus, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Top navigation bar for the Parent / Guardian Portal.
 * Displays only the authenticated parent's identity and parent-scoped actions.
 */
export default function ParentNavbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      {/* Left: Mobile menu button + Portal Title */}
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
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2A56] text-white">
            <HeartPulse className="h-4 w-4 text-teal-300" />
          </div>
          <span className="text-sm font-bold text-[#0F2A56]">NutriGuard AI</span>
        </div>

        <div className="hidden lg:block">
          <h1 className="text-sm font-semibold text-[#0F2A56]">
            Family Nutrition &amp; Child Growth Portal
          </h1>
          <p className="text-[11px] text-slate-500">
            Private workspace for your registered children
          </p>
        </div>
      </div>

      {/* Right: Quick Register Child, Parent Identity, Sign Out */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <Link
          to="/parent/register-child"
          className="hidden items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 sm:inline-flex"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Register Child
        </Link>

        <Link
          to="/parent/profile"
          className="flex items-center gap-2.5 border-l border-slate-200 pl-3 text-left transition-opacity hover:opacity-85"
          title="View My Profile"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
            <User className="h-4 w-4" />
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-slate-900">
              {user?.fullName || 'Parent User'}
            </p>
            <p className="text-[11px] text-slate-500">Parent / Guardian</p>
          </div>
        </Link>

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

