import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';

export interface ThankYouPageProps {
  onBackToHome?: () => void;
}

export const ThankYouPage: React.FC<ThankYouPageProps> = ({ onBackToHome }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div
      className="min-h-screen w-full text-[#f8fafc] font-body antialiased flex flex-col justify-between px-4 sm:px-6"
      style={{
        backgroundColor: '#071026',
        backgroundImage:
          'radial-gradient(circle at 50% 20%, rgba(248, 193, 44, 0.14) 0%, transparent 52%), radial-gradient(circle at 50% 80%, rgba(224, 36, 117, 0.10) 0%, transparent 55%)',
      }}
    >
      {/* Main Centered Content */}
      <main className="flex-1 flex flex-col items-center justify-center py-12 sm:py-16">
        <div className="w-full max-w-2xl text-center flex flex-col items-center">
          {/* Empyrean Logo */}
          <button
            type="button"
            onClick={onBackToHome}
            className="mb-8 sm:mb-10 cursor-pointer focus:outline-none transition-transform duration-200 hover:scale-105"
            title="Back to Empyrean Home"
          >
            <img
              src="/assets/empyrean/logo-empyrean.webp"
              alt="Empyrean — Annual Fest of IIM Jammu"
              className="h-24 sm:h-32 md:h-36 w-auto object-contain drop-shadow-[0_8px_28px_rgba(248,193,44,0.35)]"
            />
          </button>

          {/* Big Thank You Note */}
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#f8c12c]/15 border border-[#f8c12c]/40 text-[#f8c12c] text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] mb-5">
            Empyrean 2026 &bull; IIM Jammu
          </span>

          <h1 className="font-heading text-4xl sm:text-6xl md:text-7xl text-[#fff4d9] leading-[1.08] tracking-wide drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
            Thank You!
          </h1>

          <p className="mt-5 text-xl sm:text-2xl md:text-3xl font-semibold text-[#f8c12c] leading-snug">
            Tickets Are Now Sold Out
          </p>

          <p className="mt-5 text-base sm:text-lg md:text-xl text-slate-200/90 leading-relaxed max-w-xl">
            We are truly grateful for the overwhelming love, energy, and response for Empyrean 2026.
            All passes have been completely sold out. We will come back even bigger and stronger
            next year!
          </p>

          <p className="mt-5 text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed max-w-lg">
            Stay tuned for highlights, aftermovies, and next year&rsquo;s announcements by following
            the{' '}
            <a
              href="https://www.instagram.com/empyrean_iimj/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#f8c12c] font-semibold underline underline-offset-4 hover:text-[#fde68a] transition-colors"
            >
              official Empyrean Instagram page
            </a>
            .
          </p>

          {/* Primary Actions */}
          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto">
            <a
              href="https://www.instagram.com/empyrean_iimj/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#f8c12c] hover:bg-[#fbbf24] text-[#071026] font-bold text-sm sm:text-base shadow-[0_8px_24px_rgba(248,193,44,0.28)] transition-all duration-200 hover:-translate-y-0.5"
            >
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span>Follow @empyrean_iimj</span>
            </a>

            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-white/25 bg-white/5 hover:bg-white/15 text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Home</span>
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Footer Credit */}
      <footer className="py-6 flex flex-col items-center justify-center select-none">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400/80 mb-1">
          Powered By
        </span>
        <a
          href="https://vesparsolutions.in"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center opacity-85 hover:opacity-100 transition-opacity"
          title="Powered by Vespar Solutions"
        >
          <img
            src="/sponsors/vespar-solutions.webp"
            alt="Vespar Solutions"
            className="h-9 sm:h-10 w-auto object-contain brightness-0 invert"
          />
        </a>
      </footer>
    </div>
  );
};
