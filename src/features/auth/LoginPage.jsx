import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractApiError } from '../../api/client';
import AlertBanner from '../../components/common/AlertBanner';
import { ENV } from '../../config/env';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] p-4 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E2E8E5] bg-white shadow-xl md:grid-cols-12">
        {/* Left Emerald Hero Panel */}
        <div className="dvs-hero-gradient flex flex-col justify-between p-8 text-white md:col-span-5 md:p-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-50 ring-1 ring-white/25">
              DVS Portal
            </div>
            <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight">
              {ENV.APP_NAME}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-emerald-50/90">
              Centralized management for staff, students, courses, answer script uploads,
              department-scoped examiner allocation, and real-time evaluation reporting.
            </p>
          </div>

          <div className="mt-8 space-y-2.5 rounded-2xl bg-white/10 p-4 text-xs text-emerald-50 ring-1 ring-white/15">
            <p className="font-semibold text-white">Role-Based Access</p>
            <p>Administrators manage master data, script uploads, packet assignments, and reports.</p>
            <p>Examiners securely evaluate assigned department answer scripts.</p>
          </div>
        </div>

        {/* Right Sign-in Form */}
        <div className="flex flex-col justify-center p-8 md:col-span-7 md:p-10">
          <div className="mx-auto w-full max-w-sm">
            <h2 className="text-2xl font-bold text-slate-900">Sign in to your account</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Enter your DVS username (or Staff ID) and password to continue.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {errorMsg && (
                <AlertBanner
                  type="error"
                  message={errorMsg}
                  onClose={() => setErrorMsg('')}
                />
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                  Username / Staff ID
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#136F58] focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                  Password
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#136F58] focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 h-11 w-full rounded-xl bg-[#1C222B] text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
