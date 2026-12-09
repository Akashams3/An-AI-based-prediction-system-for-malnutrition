import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  UserPlus,
  ArrowLeft,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getDistrictStates, getDistricts } from '../../services/publicService';

/**
 * Public Parent / Guardian registration page styled as a healthcare service portal.
 * Strictly registers accounts under the 'parent' role.
 */
export default function ParentRegisterPage() {
  const { registerParent } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    stateName: '',
    districtName: '',
    password: '',
    confirmPassword: '',
  });
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    getDistrictStates()
      .then((list) => {
        setStates(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, stateName: prev.stateName || list[0] }));
        }
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!form.stateName) return;
    getDistricts({ state: form.stateName, limit: 200 })
      .then((list) => {
        setDistricts(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, districtName: list[0].districtName }));
        }
      })
      .catch(() => {});
  }, [form.stateName]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = form.fullName.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPhone = form.phone.trim();

    if (!trimmedName || !trimmedEmail || !trimmedPhone || !form.password || !form.stateName || !form.districtName) {
      setError(
        'Please complete all required fields: full name, email, phone, state, district, and password.'
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (trimmedPhone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerParent({
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        password: form.password,
        stateName: form.stateName,
        districtName: form.districtName,
      });
      navigate('/parent/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      {/* Top Portal Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F2A56] text-white">
              <HeartPulse className="h-5 w-5 text-teal-300" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold text-[#0F2A56]">
                NutriGuard AI
              </span>
              <span className="block text-[11px] font-medium text-teal-700">
                Parent / Guardian Portal
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
        {/* Left Context Panel */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Family Account Registration
            </span>
            <h1 className="mt-3 text-2xl font-bold text-[#0F2A56] sm:text-3xl">
              Create Your Parent / Guardian Account
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Register once to securely manage your children&apos;s growth
              records, submit nutritional screening measurements, and access
              personalized diet and specialist care guidance.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              What You Receive
            </p>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>Private dashboard restricted strictly to your own children</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>Dedicated child registration and optional reference photo upload</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>Organized assessment history and nutrition guidance</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Registration Card */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-teal-700 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Parent Registration
                </h2>
                <p className="text-xs text-slate-500">
                  Public registration creates Parent / Guardian accounts only.
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626] sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="reg-fullname"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Parent / Guardian Full Name{' '}
                  <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="reg-fullname"
                    type="text"
                    value={form.fullName}
                    onChange={handleChange('fullName')}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-state"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Assigned State / UT <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <select
                      id="reg-state"
                      value={form.stateName}
                      onChange={handleChange('stateName')}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    >
                      {states.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-district"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Assigned District <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    id="reg-district"
                    value={form.districtName}
                    onChange={handleChange('districtName')}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.districtName}>
                        {d.districtName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Email Address <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={handleChange('email')}
                      placeholder="parent@example.com"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Phone Number <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="reg-phone"
                      type="tel"
                      value={form.phone}
                      onChange={handleChange('phone')}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-state"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Assigned State / UT <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <select
                      id="reg-state"
                      value={form.stateName}
                      onChange={handleChange('stateName')}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    >
                      {states.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-district"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Assigned District <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    id="reg-district"
                    value={form.districtName}
                    onChange={handleChange('districtName')}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.districtName}>
                        {d.districtName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Password <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={handleChange('password')}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-10 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-2.5 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Confirm Password <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="reg-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={handleChange('confirmPassword')}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-10 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      className="absolute right-2.5 top-2.5 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {submitting ? 'Creating Account...' : 'Register'}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <p>
                Already have a Parent account?{' '}
                <Link
                  to="/parent/login"
                  className="font-semibold text-[#0F2A56] hover:text-teal-700"
                >
                  Parent Sign In
                </Link>
              </p>
              <Link
                to="/admin/login"
                className="text-slate-400 underline hover:text-slate-600"
              >
                Admin Portal
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
