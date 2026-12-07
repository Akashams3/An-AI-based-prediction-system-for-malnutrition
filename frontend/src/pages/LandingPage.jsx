import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Users,
  ShieldCheck,
  ArrowRight,
  UserPlus,
  LogIn,
  Activity,
  BellRing,
  ClipboardCheck,
  Lock,
  Info,
  LogOut,
  Apple,
  Stethoscope,
  History,
  Camera,
  Server,
  CheckCircle2,
  Menu,
  X,
  Phone,
  Mail,
  MapPin,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../services/authService';
import { getPublicConfig } from '../services/publicService';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Parent Registration',
    description:
      'Parents or guardians create a private family account to securely manage their own children.',
    icon: UserPlus,
  },
  {
    step: '02',
    title: 'Child Information & Photo Upload',
    description:
      'Enter child age or date of birth, gender, height, weight, optional MUAC, and an optional reference photograph.',
    icon: Camera,
  },
  {
    step: '03',
    title: 'Nutritional Assessment',
    description:
      'Submit structured anthropometric measurements through the guided assessment workflow.',
    icon: ClipboardCheck,
  },
  {
    step: '04',
    title: 'Backend Risk Analysis',
    description:
      'Measurements persist in MySQL and integrate with the pluggable AI screening engine for clinical support.',
    icon: Server,
  },
  {
    step: '05',
    title: 'Diet Guidance & Specialist Care',
    description:
      'Review tailored nutritional guidance, assessment history, and pediatric specialist follow-up advice.',
    icon: Stethoscope,
  },
];

const PORTAL_FEATURES = [
  {
    title: 'Child Growth Monitoring',
    description:
      'Track height, weight, and optional MUAC measurements over time in an organized child health profile.',
    icon: TrendingUp,
    accent: 'bg-teal-50 text-teal-700',
  },
  {
    title: 'Nutritional Risk Assessment',
    description:
      'Structured anthropometric intake stored in MySQL and prepared for WHO Z-score and ML risk evaluation.',
    icon: ClipboardCheck,
    accent: 'bg-blue-50 text-[#1E3A8A]',
  },
  {
    title: 'Early Warning Alerts',
    description:
      'Surface priority risk flags promptly so clinicians and guardians can coordinate timely follow-up care.',
    icon: BellRing,
    accent: 'bg-amber-50 text-amber-700',
  },
  {
    title: 'Diet Recommendations',
    description:
      'Clear, practical nutrition guidance structured around age-appropriate protein, iron, and energy needs.',
    icon: Apple,
    accent: 'bg-emerald-50 text-emerald-700',
  },
  {
    title: 'Specialist Referrals',
    description:
      'Actionable pediatric doctor and community nutrition clinic recommendations when clinical review is advised.',
    icon: Stethoscope,
    accent: 'bg-sky-50 text-sky-800',
  },
  {
    title: 'Assessment History',
    description:
      'Private chronological record of past screenings scoped strictly to each parent’s registered children.',
    icon: History,
    accent: 'bg-slate-100 text-[#0F2A56]',
  },
];

/**
 * Public healthcare portal homepage for NutriGuard AI backed by MySQL portal_config.
 */
export default function LandingPage() {
  const { isAuthenticated, user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [portalConfig, setPortalConfig] = useState({});
  const [aiConfigured, setAiConfigured] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPublicConfig()
      .then((res) => {
        if (!cancelled) {
          setPortalConfig(res.config || {});
          setAiConfigured(Boolean(res.aiConfigured));
        }
      })
      .catch(() => {
        // Keep page usable even if config request fails temporarily
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dashboardPath =
    role === ROLES.ADMIN ? '/admin/dashboard' : '/parent/dashboard';

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Features', href: '#features' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <div id="home" className="min-h-screen bg-[#F8FAFC] text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="border-b border-slate-100 bg-[#0F2A56] px-4 py-1.5 text-center text-xs text-slate-200 sm:px-6">
          <span>
            {portalConfig.portal_tagline ||
              'Pediatric Nutrition Screening & Early Warning Portal'}
          </span>
        </div>

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F2A56] text-white shadow-sm">
              <HeartPulse className="h-5 w-5 text-teal-300" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-[#0F2A56]">
                NutriGuard AI
              </span>
              <span className="block text-[11px] font-medium text-teal-700">
                Child Nutrition &amp; Early Warning
              </span>
            </div>
          </Link>

          <nav
            aria-label="Homepage Navigation"
            className="hidden items-center gap-6 lg:flex"
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-[#0F2A56]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            {isAuthenticated ? (
              <>
                <span className="text-xs text-slate-600">
                  Signed in as{' '}
                  <strong className="text-slate-900">{user?.fullName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => navigate(dashboardPath)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2A56] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1E3A8A]"
                >
                  Go to Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/parent/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#0F2A56] transition-colors hover:bg-slate-100"
                >
                  Parent Login
                </Link>
                <Link
                  to="/parent/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2A56] transition-colors hover:bg-slate-50"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  Admin Login
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <nav className="flex flex-col space-y-2">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(dashboardPath)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2A56] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Go to Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/parent/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Get Started (Parent Registration)
                  </Link>
                  <Link
                    to="/parent/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#0F2A56]"
                  >
                    Parent Login
                  </Link>
                  <Link
                    to="/admin/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Admin Login
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#0F2A56] via-[#163A70] to-[#134E4A] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-teal-200">
              <Activity className="h-3.5 w-3.5" />
              AI-Based Malnutrition Risk Prediction &amp; Early Warning System
            </span>

            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              Early Detection. Better Nutrition. Healthier Futures.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              NutriGuard AI helps parents and healthcare professionals monitor
              child growth, identify potential nutritional risks, and coordinate
              timely nutritional care through structured assessments stored
              securely in MySQL.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={isAuthenticated ? dashboardPath : '/parent/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-md transition-colors hover:bg-teal-400"
              >
                {isAuthenticated ? 'Open My Dashboard' : 'Get Started'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                Learn How It Works
              </a>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 border-t border-white/15 pt-6 text-xs text-slate-200 sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
                <span>Private Parent Child Profiles</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
                <span>MySQL Persistent Growth Intake</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
                <span>Role-Protected Clinical Portal</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/95 p-6 text-slate-800 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F2A56] text-white">
                    <HeartPulse className="h-5 w-5 text-teal-300" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F2A56]">
                      Guided Screening Pathway
                    </p>
                    <p className="text-xs text-slate-500">
                      Family &amp; Clinical Care Coordination
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  Healthcare Portal
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <svg
                  viewBox="0 0 360 150"
                  className="h-36 w-full"
                  role="img"
                  aria-label="Pediatric growth monitoring and nutritional care illustration"
                >
                  <rect x="0" y="0" width="360" height="150" rx="12" fill="#F8FAFC" />
                  <line x1="28" y1="30" x2="332" y2="30" stroke="#E2E8F0" strokeDasharray="4 4" />
                  <line x1="28" y1="65" x2="332" y2="65" stroke="#E2E8F0" strokeDasharray="4 4" />
                  <line x1="28" y1="100" x2="332" y2="100" stroke="#E2E8F0" strokeDasharray="4 4" />
                  <line x1="28" y1="125" x2="332" y2="125" stroke="#CBD5E1" />
                  <path
                    d="M36 112 C95 104, 155 82, 215 62 C260 47, 295 38, 326 30"
                    fill="none"
                    stroke="#0F766E"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <circle cx="36" cy="112" r="5" fill="#0F2A56" />
                  <circle cx="132" cy="89" r="5" fill="#0F2A56" />
                  <circle cx="228" cy="58" r="5" fill="#0F766E" />
                  <circle cx="326" cy="30" r="6" fill="#16A34A" />
                  <text x="30" y="141" fontSize="10" fill="#64748B">Register</text>
                  <text x="112" y="141" fontSize="10" fill="#64748B">Measure</text>
                  <text x="208" y="141" fontSize="10" fill="#64748B">Analyze</text>
                  <text x="298" y="141" fontSize="10" fill="#0F766E" fontWeight="600">Care Plan</text>
                </svg>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <span className="font-medium text-slate-700">
                    Anthropometric Inputs
                  </span>
                  <span className="font-semibold text-[#0F2A56]">
                    Height • Weight • MUAC
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <span className="font-medium text-slate-700">
                    AI Screening Engine
                  </span>
                  <span
                    className={`font-semibold ${
                      aiConfigured ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {aiConfigured ? 'Connected & Active' : 'Ready to Configure'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <span className="font-medium text-slate-700">
                    Guidance &amp; Follow-up
                  </span>
                  <span className="font-semibold text-emerald-700">
                    Diet &amp; Specialist Referral
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0F2A56]">
              About NutriGuard AI
            </span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">
              A Structured Healthcare Service Portal for Child Nutrition
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              NutriGuard AI bridges home child growth tracking and clinical
              pediatric oversight. Families get a private workspace to record
              their children&apos;s measurements and review nutritional guidance,
              while authorized administrators monitor screening records and early
              warning alerts.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-[#0F2A56]">
                  For Parents &amp; Guardians
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Simple child registration, measurement submission, and easy-to-follow nutrition care steps.
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-teal-800">
                  For Clinical Administrators
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Population-level risk summaries, monthly assessment trends, and priority alert review.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              Public Health Impact
            </span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">
              Why Early Nutritional Screening Matters
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Childhood growth changes often appear before severe clinical
              symptoms become visible. Consistent tracking of height, weight,
              and mid-upper arm circumference (MUAC) helps care teams identify
              emerging growth faltering early—when dietary support and timely
              pediatric consultation are most effective.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>Supports proactive follow-up before moderate risk escalates.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>Keeps longitudinal measurement records organized for doctor visits.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>Pairs screening outcomes with practical nutrition and specialist guidance.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200 bg-white py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              5-Step Screening Process
            </span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              How NutriGuard AI Works
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              A clear, guided workflow from family registration to database-backed
              nutritional tracking and clinical recommendations.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative flex flex-col rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2A56] text-xs font-bold text-white">
                      {item.step}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0F2A56]">
            Platform Capabilities
          </span>
          <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
            Key Features Built for Families &amp; Care Teams
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Designed around clarity, privacy, and FastAPI + MySQL persistence.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PORTAL_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* User Portals */}
      <section
        id="portals"
        className="border-y border-slate-200 bg-white py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-[#0F2A56]">
              Role-Based Access
            </span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              Choose Your NutriGuard AI Portal
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Parents and clinical administrators access separate workspaces
              protected by strict role-based authentication.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 border-t-4 border-t-teal-700 bg-[#F8FAFC] p-7 shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Users className="h-6 w-6" />
                  </div>
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                    Family Portal
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-slate-900">
                  Parent / Guardian Portal
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Create your parent account or sign in to register your
                  children, upload an optional reference photo, record growth
                  measurements, and view your child&apos;s guidance.
                </p>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/parent/register"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
                >
                  <UserPlus className="h-4 w-4" />
                  Register
                </Link>
                <Link
                  to="/parent/login"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2A56] transition-colors hover:bg-slate-50"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 border-t-4 border-t-[#0F2A56] bg-[#F8FAFC] p-7 shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#0F2A56]">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700">
                    <Lock className="h-3 w-3" />
                    Authorized Staff
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-slate-900">
                  Admin / Clinical Portal
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  For authorized pediatric health officers and program
                  administrators to review population risk analytics, early
                  warning alerts, and clinical reports. Public Admin
                  registration is disabled.
                </p>
              </div>

              <div className="mt-7">
                <Link
                  to="/admin/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2A56] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1E3A8A]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Sign In
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Medical Disclaimer & Contact */}
      <section
        id="contact"
        className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex items-start gap-3.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-5 text-sm text-amber-950">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h3 className="font-bold text-amber-950">
              Important Medical Disclaimer
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-amber-900 sm:text-sm">
              {portalConfig.medical_disclaimer ||
                'NutriGuard AI is an early-warning screening and nutritional support tool and does not replace pediatric medical evaluation.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:grid-cols-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700">
              <Info className="h-3.5 w-3.5" />
              Portal Support
            </span>
            <h3 className="mt-2 text-lg font-bold text-slate-900">
              Contact NutriGuard AI Helpdesk
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Questions about parent registration, child growth tracking, or
              clinical portal access? Reach out to the program support team.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2A56]" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Email Support
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {portalConfig.support_email || 'Loaded from database'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {portalConfig.support_hours || ''}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5 text-xs text-slate-700">
                <Phone className="h-4 w-4 text-teal-700" />
                <span>Helpline: {portalConfig.helpline_phone || 'Available via clinic'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700">
                <MapPin className="h-4 w-4 text-teal-700" />
                <span>{portalConfig.program_name || 'Pediatric Nutrition Program'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-[#0F2A56] text-slate-300">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-teal-300">
                <HeartPulse className="h-5 w-5" />
              </div>
              <span className="text-base font-bold text-white">
                NutriGuard AI
              </span>
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-300">
              Malnutrition Risk Prediction and Early Warning System supporting
              parents, guardians, and pediatric health administrators.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Navigation
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              {navLinks.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Portals
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/parent/login" className="transition-colors hover:text-white">
                  Parent Login
                </Link>
              </li>
              <li>
                <Link to="/parent/register" className="transition-colors hover:text-white">
                  Parent Registration
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="transition-colors hover:text-white">
                  Admin Login (Authorized)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">
          NutriGuard AI • FastAPI + MySQL Connected
        </div>
      </footer>
    </div>
  );
}
