import React, { useEffect } from 'react';

export interface ThankYouPageProps {
  onBackToHome?: () => void;
}

export const ThankYouPage: React.FC<ThankYouPageProps> = ({ onBackToHome }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#071026] text-[#f8fafc] antialiased flex flex-col justify-between px-6 sm:px-8">
      <main className="flex-1 flex flex-col items-center justify-center py-12 sm:py-16">
        <div className="w-full max-w-2xl text-center flex flex-col items-center">
          <button
            type="button"
            onClick={onBackToHome}
            className="mb-8 sm:mb-10 cursor-pointer focus:outline-none"
            title="Empyrean Home"
          >
            <img
              src="/assets/empyrean/logo-empyrean.webp"
              alt="Empyrean — Annual Fest of IIM Jammu"
              className="h-24 sm:h-32 md:h-36 w-auto object-contain"
            />
          </button>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-normal text-[#fff4d9] leading-tight tracking-tight"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Thank You.
          </h1>

          <p
            className="mt-4 text-xl sm:text-2xl md:text-3xl text-[#f8c12c] font-normal leading-snug"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Tickets are now sold out.
          </p>

          <p className="mt-6 text-base sm:text-lg text-slate-200/90 leading-relaxed max-w-xl font-normal">
            We are genuinely grateful for the incredible response to Empyrean 2026. All passes have
            been sold out, and we promise to come back even stronger next year.
          </p>

          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-lg font-normal">
            Follow the{' '}
            <a
              href="https://www.instagram.com/empyrean_iimj/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#f8c12c] underline underline-offset-4 hover:text-[#fde68a] transition-colors"
            >
              Empyrean Instagram page
            </a>{' '}
            for highlights, updates, and next year&rsquo;s announcements.
          </p>
        </div>
      </main>

      <footer className="py-6 flex flex-col items-center justify-center select-none">
        <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400/80 mb-1">
          Powered By
        </span>
        <a
          href="https://vesparsolutions.in"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity"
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
