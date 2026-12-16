import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Ticket,
  Send,
  Lock,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import {
  supabase,
  createQuickTicket,
  sendVerifiedTicketEmail,
  fetchCurrentUserRolePermissions,
  type RolePermissions,
} from '../lib/supabase';

export interface QuickTicketsPageProps {
  onOpenTickets?: () => void;
  onBackToHome?: () => void;
}

const PoweredByVespar: React.FC = () => (
  <div className="pt-8 pb-6 flex flex-col items-center justify-center select-none">
    <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400 mb-1">
      Powered By
    </span>
    <a
      href="https://vesparsolutions.in"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center opacity-90 hover:opacity-100 transition-opacity"
      title="Powered by Vespar Solutions"
    >
      <img
        src="/sponsors/vespar-solutions.webp"
        alt="Vespar Solutions"
        className="h-11 sm:h-12 w-auto object-contain"
      />
    </a>
  </div>
);

export const QuickTicketsPage: React.FC<QuickTicketsPageProps> = ({
  onOpenTickets,
  onBackToHome,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [roleLoading, setRoleLoading] = useState(false);
  const [rolePermissions, setRolePermissions] = useState<RolePermissions | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [aadhar, setAadhar] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    utrNumber: string;
    qrCodeId: string;
    verifiedId: number;
    email: string;
    resendEmailId?: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!session?.user?.id) {
      setRolePermissions(null);
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);
    fetchCurrentUserRolePermissions(session.user.id).then((perms) => {
      if (!mounted) return;
      setRolePermissions(perms);
      setRoleLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [session]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setRolePermissions(null);
    setErrorMsg(null);
    setSuccessInfo(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading) return;
    setLoginError(null);
    setLoginLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    setLoginLoading(false);
    if (error) {
      setLoginError(error.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !session?.access_token) return;
    setErrorMsg(null);
    setSuccessInfo(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const aadharDigits = aadhar.replace(/\D/g, '');

    if (!trimmedName) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    if (!trimmedEmail.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (aadharDigits.length > 0 && aadharDigits.length !== 12) {
      setErrorMsg(`Aadhar number must be 12 digits if provided (${aadharDigits.length} digits entered).`);
      return;
    }

    setSubmitting(true);
    const result = await createQuickTicket({
      name: trimmedName,
      email: trimmedEmail,
      aadhar: aadharDigits || undefined,
    });

    if (!result.success || !result.verifiedId) {
      setSubmitting(false);
      setErrorMsg(result.errorMessage || 'Could not create quick ticket.');
      return;
    }

    const emailResult = await sendVerifiedTicketEmail(
      result.verifiedId,
      session.access_token,
      false
    );
    setSubmitting(false);

    if (!emailResult.success) {
      setErrorMsg(
        `Ticket #${result.verifiedId} was saved in verified & all_access (UTR: ${result.utrNumber}), but sending email failed: ${
          emailResult.errorMessage || 'Unknown error'
        }. You can retry from the Quick Tickets tab in Admin.`
      );
      return;
    }

    setSuccessInfo({
      verifiedId: result.verifiedId,
      utrNumber: result.utrNumber || '',
      qrCodeId: emailResult.qrCodeId || result.qrCodeId || '',
      email: trimmedEmail,
      resendEmailId: emailResult.resendEmailId,
    });
    setName('');
    setEmail('');
    setAadhar('');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-body antialiased selection:bg-[#0f172a] selection:text-white flex flex-col">
      {/* Top Navbar */}
      <header className="w-full bg-white border-b border-slate-100">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToHome}
            className="flex items-center cursor-pointer focus:outline-none"
            title="Back to Empyrean Website"
          >
            <img
              src="/assets/empyrean/logo-empyrean.webp"
              alt="Empyrean — Annual Fest of IIM Jammu"
              className="h-9 sm:h-11 w-auto object-contain"
            />
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {session && rolePermissions?.roleId && (
              <span className="hidden md:inline-block px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                Role {rolePermissions.roleId} ({rolePermissions.roleName})
              </span>
            )}

            {onOpenTickets && (
              <button
                type="button"
                onClick={onOpenTickets}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Tickets Page</span>
              </button>
            )}

            {session && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f172a] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}

            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-900 text-xs font-medium transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Back to Fest Site</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10 sm:py-14">
        {authChecking || roleLoading ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 py-10">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{authChecking ? 'Checking admin session...' : 'Verifying Role 1 access...'}</span>
          </div>
        ) : !session ? (
          <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Lock className="w-3.5 h-3.5" />
              <span>Admin Authentication</span>
            </div>
            <h1 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Quick Tickets Sign In
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 leading-relaxed">
              Sign in with your admin account to issue and email All-Access passes.
            </p>

            {loginError && (
              <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200/80 text-red-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="qt-login-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="qt-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="qt-login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="qt-login-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 rounded-xl bg-[#0f172a] hover:bg-black disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>
          </div>
        ) : !rolePermissions?.canAccessQuickTickets ? (
          <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-600">
              <ShieldAlert className="w-4 h-4" />
              <span>Access Denied</span>
            </div>
            <h1 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Role 1 Required
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Your account (<span className="font-semibold text-slate-900">{session.user.email}</span>)
              {rolePermissions?.roleId
                ? ` has Role ${rolePermissions.roleId} (${rolePermissions.roleName}), which does not include Quick Tickets access.`
                : ' does not have an active role assigned in user_roles yet.'}
            </p>
            {rolePermissions?.errorMessage && (
              <p className="mt-2 text-xs text-red-600 font-medium">
                {rolePermissions.errorMessage}
              </p>
            )}
            <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-600 break-all">
              UID: {session.user.id}
            </div>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex-1 py-2.5 rounded-xl bg-[#0f172a] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out &amp; Switch Account</span>
              </button>
            </div>
          </div>
        ) : (
        <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Quick Tickets
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500 leading-relaxed">
            Create an All-Access pass and email the PDF ticket directly to the attendee.
          </p>

          {errorMsg && (
            <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200/80 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successInfo && (
            <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">
                  Ticket #{successInfo.verifiedId} created &amp; sent to {successInfo.email}.
                </div>
                <div className="mt-1 font-mono text-[11px] text-emerald-700 break-all">
                  UTR: {successInfo.utrNumber} &bull; QR: {successInfo.qrCodeId}
                  {successInfo.resendEmailId ? ` • Email ID: ${successInfo.resendEmailId}` : ''}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="quick-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Name<span className="text-red-500">*</span>
              </label>
              <input
                id="quick-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="quick-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email Id<span className="text-red-500">*</span>
              </label>
              <input
                id="quick-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="quick-aadhar"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Aadhar <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="quick-aadhar"
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={aadhar}
                onChange={(e) => setAadhar(e.target.value)}
                placeholder="12-digit Aadhar Number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#0f172a] hover:bg-black disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Ticket...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Ticket</span>
                </>
              )}
            </button>
          </form>
        </div>
        )}

        <PoweredByVespar />
      </main>
    </div>
  );
};
