import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractApiError } from '../../api/client';
import AlertBanner from '../../components/common/AlertBanner';
import {
  AcademicCapIcon,
  ArrowRightIcon,
  BrandSignalIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  DocumentTextIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
  MapPinIcon,
  ShieldCheckIcon,
  UploadCloudIcon,
  UserIcon,
} from '../../components/common/Icons';
import { ENV } from '../../config/env';
import { useAuth } from '../../context/AuthContext';

const VALUATION_STAGES = [
  { step: '01', label: 'Script Upload', icon: UploadCloudIcon, tone: 'text-indigo-300 border-indigo-400/30 bg-indigo-500/20' },
  { step: '02', label: 'Allocation', icon: ClipboardCheckIcon, tone: 'text-violet-300 border-violet-400/30 bg-violet-500/20' },
  { step: '03', label: 'Evaluation', icon: DocumentTextIcon, tone: 'text-sky-300 border-sky-400/30 bg-sky-500/20' },
  { step: '04', label: 'Reports', icon: ChartBarIcon, tone: 'text-amber-300 border-amber-400/30 bg-amber-500/20' },
];

const HIGHLIGHTS = [
  {
    title: 'Side-by-Side PDF Viewer',
    description: 'Inspect answer scripts directly alongside synchronized mark entry boxes.',
    icon: DocumentTextIcon,
    accent: 'text-indigo-300 bg-indigo-500/15 border-indigo-400/25',
  },
  {
    title: 'Strict Mark Validation',
    description: 'Whole-number scoring with automatic maximum-mark guardrails.',
    icon: ClipboardCheckIcon,
    accent: 'text-violet-300 bg-violet-500/15 border-violet-400/25',
  },
  {
    title: 'Scoped Governance',
    description: 'Isolated coordinator controls and department examiner work queues.',
    icon: ChartBarIcon,
    accent: 'text-amber-300 bg-amber-500/15 border-amber-400/25',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim() || !password) {
      setErrorMsg('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(username.trim(), password);
      if (loggedUser?.role === 'ADMIN' || loggedUser?.is_superuser) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/examiner/scripts', { replace: true });
      }
    } catch (err) {
      setErrorMsg(
        extractApiError(err, 'Invalid username or password. Please verify your credentials.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dvs-login-canvas relative flex min-h-screen flex-col justify-center overflow-hidden text-white">
      {/* Subtle architectural grid & decorative geometric vector backdrop */}
      <div
        aria-hidden="true"
        className="dvs-login-grid pointer-events-none absolute inset-0 opacity-85"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 800 800"
        className="pointer-events-none absolute -top-48 -left-48 h-[560px] w-[560px] text-indigo-400/15"
        fill="none"
      >
        <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
        <circle cx="400" cy="400" r="300" stroke="currentColor" strokeDasharray="6 8" strokeWidth="1" />
        <circle cx="400" cy="400" r="380" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        className="pointer-events-none absolute -right-40 -bottom-40 h-[480px] w-[480px] text-violet-400/15"
        fill="none"
      >
        <circle cx="300" cy="300" r="160" stroke="currentColor" strokeWidth="1" />
        <circle cx="300" cy="300" r="240" stroke="currentColor" strokeDasharray="4 8" strokeWidth="1" />
      </svg>

      {/* Main Responsive Container */}
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center lg:gap-x-12 lg:gap-y-6">
          {/* Top-Left: Application Branding, Welcome Message & Headline */}
          <section className="space-y-4 lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:self-end">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5">
                <span className="dvs-brand-gradient flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-[0_10px_22px_-4px_rgba(62,56,245,0.65)] ring-1 ring-white/20">
                  <BrandSignalIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold tracking-tight text-white sm:text-base">
                    {ENV.APP_NAME}
                  </p>
                  <p className="text-[11px] font-medium tracking-wider text-indigo-300/90 uppercase">
                    Academic Examination Suite
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Authorized Portal
              </span>
            </div>

            <div className="space-y-3 pt-1">
              <h1 className="text-3xl font-bold leading-[1.14] tracking-[-0.03em] text-white sm:text-4xl lg:text-[42px]">
                Digital Valuation Built for{' '}
                <span className="bg-gradient-to-r from-[#818CF8] via-[#C084FC] to-[#FBBF24] bg-clip-text text-transparent">
                  Accuracy &amp; Trust
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[#B6C0E4] sm:text-[15px]">
                Welcome to the unified academic script valuation workspace. Coordinate courses,
                question papers, sealed script packets, examiner allocations, and verified mark
                reporting from one streamlined system.
              </p>
            </div>
          </section>

          {/* Right: Prominent Login Card */}
          <section className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
            <div className="overflow-hidden rounded-[26px] border border-[#C7D0F0]/35 bg-[#EEF1FB] text-[#12131A] shadow-[0_32px_70px_-15px_rgba(3,5,18,0.75)]">
              <div className="dvs-brand-gradient h-1.5 w-full" />

              <div className="p-6 sm:p-8">
                <div className="mb-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CFD8FA] bg-[#E2E7FD] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#3731E0] uppercase">
                    <ShieldCheckIcon className="h-3.5 w-3.5" />
                    Secure Portal Access
                  </span>
                  <h2 className="mt-3.5 text-2xl font-bold tracking-tight text-[#12131A]">
                    Welcome back
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#555D74]">
                    Sign in with your assigned username or Staff ID to access your DVS workspace.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {errorMsg && (
                    <AlertBanner
                      type="error"
                      message={errorMsg}
                      onClose={() => setErrorMsg('')}
                    />
                  )}

                  <div>
                    <label
                      htmlFor="login-username"
                      className="mb-1.5 block text-xs font-semibold tracking-wide text-[#2A3045] uppercase"
                    >
                      Username / Staff ID
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#6A738E]">
                        <UserIcon className="h-4.5 w-4.5" />
                      </span>
                      <input
                        id="login-username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter username or Staff ID"
                        className="h-11.5 w-full rounded-xl border border-[#D3DAF0] bg-white pr-3.5 pl-10 text-sm text-[#12131A] shadow-2xs transition placeholder:text-[#8E96B0] hover:border-[#AEB8DF] focus:border-[#3E38F5] focus:ring-4 focus:ring-[#3E38F5]/14 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="mb-1.5 block text-xs font-semibold tracking-wide text-[#2A3045] uppercase"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#6A738E]">
                        <LockClosedIcon className="h-4.5 w-4.5" />
                      </span>
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="h-11.5 w-full rounded-xl border border-[#D3DAF0] bg-white pr-11 pl-10 text-sm text-[#12131A] shadow-2xs transition placeholder:text-[#8E96B0] hover:border-[#AEB8DF] focus:border-[#3E38F5] focus:ring-4 focus:ring-[#3E38F5]/14 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-1.5 my-1 flex w-9 items-center justify-center rounded-lg text-[#6A738E] transition hover:bg-[#EDF0FA] hover:text-[#3E38F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E38F5]"
                      >
                        {showPassword ? (
                          <EyeSlashIcon className="h-4.5 w-4.5" />
                        ) : (
                          <EyeIcon className="h-4.5 w-4.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#3E38F5] via-[#5335F6] to-[#7C3AED] px-6 text-sm font-semibold text-white shadow-[0_12px_26px_-6px_rgba(62,56,245,0.55)] transition duration-200 hover:-translate-y-0.5 hover:from-[#312CD6] hover:via-[#4629E0] hover:to-[#6D28D9] hover:shadow-[0_18px_32px_-6px_rgba(62,56,245,0.65)] focus-visible:ring-4 focus-visible:ring-[#3E38F5]/30 focus-visible:outline-none active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    {submitting ? (
                      <>
                        <svg
                          className="h-4 w-4 animate-spin text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <circle
                            className="opacity-30"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="3"
                          />
                          <path
                            className="opacity-95"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                          />
                        </svg>
                        <span>Signing in...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to Workspace</span>
                        <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-6 rounded-2xl border border-[#D8E0F4] bg-[#E3E8F8] p-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#2E354D]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#3E38F5]" />
                      Administrator Console
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#7C3AED]" />
                      Examiner Valuation
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#555D74]">
                    Navigation and workspace permissions are assigned automatically based on your
                    account role.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom-Left: Supporting Valuation Pipeline Visual, Highlights & Institution Banner */}
          <section className="space-y-4 lg:col-span-7 lg:col-start-1 lg:row-start-2 lg:self-start">
            {/* Visual Workflow Schematic Panel */}
            <div className="rounded-2xl border border-white/12 bg-[#141936]/85 p-4 backdrop-blur-md sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wider text-indigo-200/90 uppercase">
                  End-to-End Evaluation Architecture
                </span>
                <span className="rounded-full border border-indigo-400/25 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200">
                  Role-Secured Flow
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {VALUATION_STAGES.map((stage, idx) => {
                  const Icon = stage.icon;
                  return (
                    <div
                      key={stage.step}
                      className="relative flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.04] p-3 transition hover:border-indigo-400/35 hover:bg-white/[0.07]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${stage.tone}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="text-[11px] font-bold tracking-wider text-slate-400 tabular-nums">
                          {stage.step}
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs font-semibold text-white">{stage.label}</p>
                      {idx < VALUATION_STAGES.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 -right-2.5 hidden h-[2px] w-3 -translate-y-1/2 bg-gradient-to-r from-indigo-400/70 to-violet-400/30 sm:block"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Three Compact System Pillars */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/10 bg-[#151B3A]/75 p-4 backdrop-blur-sm transition hover:border-indigo-400/30 hover:bg-[#192045]"
                  >
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${item.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="mt-3 text-xs font-bold tracking-tight text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#A7B2D9]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Institutional Branding & Address Crest */}
            <div className="flex flex-col gap-3 rounded-2xl border border-indigo-300/20 bg-gradient-to-r from-[#3E38F5]/20 via-[#6334F6]/12 to-white/[0.03] px-4 py-3.5 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3 sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-300">
                  <AcademicCapIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">Jamal Mohamed College</p>
                  <p className="mt-0.5 flex items-start gap-1 text-xs text-[#B6C0E4] sm:items-center">
                    <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300/90 sm:mt-0" />
                    <span>7, Race Course Road, Kaja Nagar, Tiruchirappalli, Tamil Nadu 620020</span>
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
