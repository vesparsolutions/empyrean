import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { submitAadharCorrection } from '../lib/supabase';

export interface TicketsCorrectionPageProps {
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

export const TicketsCorrectionPage: React.FC<TicketsCorrectionPageProps> = ({
  onOpenTickets,
  onBackToHome,
}) => {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [aadhar, setAadhar] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const aadharDigits = aadhar.replace(/\D/g, '');

    if (!trimmedEmail.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }

    if (!trimmedName) {
      setErrorMsg('Please enter your registered full name.');
      return;
    }

    if (aadharDigits.length !== 12) {
      setErrorMsg(`Please enter a valid 12-digit Aadhar number (${aadharDigits.length} digits entered).`);
      return;
    }

    if (!confirmed) {
      setErrorMsg('Please tick the confirmation checkbox that all details are accurate.');
      return;
    }

    setSubmitting(true);
    const result = await submitAadharCorrection({
      email: trimmedEmail,
      name: trimmedName,
      aadhar: aadharDigits,
    });
    setSubmitting(false);

    if (!result.success) {
      setErrorMsg(result.errorMessage || 'Could not update your Aadhar details.');
      return;
    }

    setSuccessMsg(
      `Your Aadhar number has been updated for ${result.updatedCount || 1} verified ticket${
        (result.updatedCount || 1) > 1 ? 's' : ''
      }.`
    );
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-body antialiased selection:bg-[#0f172a] selection:text-white flex flex-col">
      {/* Top Navbar matching /tickets */}
      <header className="w-full bg-white border-b border-slate-100">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToHome}
            className="flex items-center gap-2.5 cursor-pointer group focus:outline-none"
            title="Back to Empyrean Website"
          >
            <img
              src="/assets/empyrean/logo-empyrean.webp"
              alt="Empyrean — Annual Fest of IIM Jammu"
              className="h-10 sm:h-12 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </button>

          <div className="flex items-center gap-2.5">
            {onOpenTickets && (
              <button
                type="button"
                onClick={onOpenTickets}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Tickets Page</span>
              </button>
            )}
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Fest Site</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(15,23,42,0.05)]">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
            <span>Verified Delegate Verification</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Ticket Details Correction
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
            Enter your registered email, name, and 12-digit Aadhar number to update your verified Empyrean 2026 pass.
          </p>

          {errorMsg && (
            <div className="mt-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mt-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="correction-email"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Registered Email<span className="text-red-500">*</span>
              </label>
              <input
                id="correction-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="name@college.edu"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="correction-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Registered Name<span className="text-red-500">*</span>
              </label>
              <input
                id="correction-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Enter full name as registered"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="correction-aadhar"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Aadhar Number<span className="text-red-500">*</span>
              </label>
              <input
                id="correction-aadhar"
                type="text"
                inputMode="numeric"
                required
                value={aadhar}
                onChange={(e) => {
                  setAadhar(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="12-digit Aadhar number"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none transition-colors tabular-nums"
              />
            </div>

            <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => {
                  setConfirmed(e.target.checked);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#0f172a] focus:ring-[#0f172a] cursor-pointer"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                I confirm that all the details I have provided above are accurate.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-[#0f172a] hover:bg-black disabled:bg-slate-600 text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit</span>
              )}
            </button>
          </form>
        </div>

        <PoweredByVespar />
      </main>
    </div>
  );
};
