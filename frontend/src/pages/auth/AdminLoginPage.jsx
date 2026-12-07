import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  ShieldCheck,
  ArrowLeft,
  Mail,
  Lock,
  LogIn,
  AlertCircle,
  Info,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Separate Administrator sign-in page backed by FastAPI + MySQL authentication.
 * Public admin self-registration is intentionally disabled.
 */
export default function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin({ email, password });
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Administrator sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8FAFC] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#1E3A8A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to NutriGuard AI Home
        </Link>

        <div className="rounded-2xl border border-slate-200 border-t-4 border-t-[#1E3A8A] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#1E3A8A]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                Authorized Staff Only
              </span>
              <h1 className="text-xl font-bold text-slate-900">
                Admin Portal Sign In
              </h1>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Sign in with your provisioned clinical administrator credentials to
            access the Pediatric Nutrition Dashboard, alerts, and reports.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@healthcenter.org"
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-900 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Verifying Access...' : 'Sign In to Admin Dashboard'}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
              <p className="text-[11px] leading-relaxed text-slate-600">
                Public administrator self-registration is disabled for clinical
                security. Accounts are provisioned directly in the database by
                your system administrator.
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Looking for family access?{' '}
            <Link
              to="/parent/login"
              className="font-semibold text-[#2563EB] hover:text-[#1E3A8A]"
            >
              Go to Parent Sign In
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <HeartPulse className="h-3.5 w-3.5 text-[#1E3A8A]" />
          <span>NutriGuard AI • Role-Protected Clinical Access</span>
        </div>
      </div>
    </div>
  );
}
