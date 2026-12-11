import React from 'react';
import borderImg from '../assets/border.png';
import trikutaImg from '../assets/trikuta.png';
import { HangingSigilsWebGL } from './HangingSigilsWebGL';

interface DiscoverEmpyreanProps {
  onRegisterClick?: (tier?: string) => void;
  isRibbonActive?: boolean;
}

/**
 * BACKUP PRESERVATION OF ARTISTS SECTION WITH 3D WEBGL HANGING SIGILS
 * Created: 2026-11-24
 * This file preserves the exact 100% working Hanging Sigils banners for the Pro-Nites artists reveal.
 */
export const DiscoverEmpyrean: React.FC<DiscoverEmpyreanProps> = ({
  isRibbonActive = true,
}) => {
  return (
    <section
      id="artists"
      className="relative z-30 min-h-screen w-full flex flex-col items-center overflow-visible pt-12 sm:pt-16 md:pt-20 select-none"
      style={{
        backgroundColor: '#FAF4E8',
        backgroundImage: `
          radial-gradient(circle at 50% 25%, rgba(254, 240, 199, 0.85) 0%, transparent 60%),
          radial-gradient(circle at 50% 65%, rgba(255, 237, 213, 0.65) 0%, transparent 55%),
          linear-gradient(to bottom, #FFFDF9 0%, #FAF3E5 24%, #F4E7CE 55%, #dfc8a5 78%, #071026 100%)
        `,
      }}
    >
      {/* 
        0. Grand Toran Arch Border (Bridging Seam between Ribbon & Artists)
        Layered ON TOP OF BOTH the dark Ribbon background (#0b1839) and light Artists background (#FAF4E8).
      */}
      <div
        id="fest-transitional-toran"
        className="absolute top-0 left-0 right-0 w-full pointer-events-none z-35 flex justify-center -translate-y-[22%] sm:-translate-y-[21%] md:-translate-y-[20%]"
        style={{
          opacity: isRibbonActive ? 1 : 0,
          transition: 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div className="relative w-full min-w-full">
          <picture className="w-full min-w-full block">
            <source srcSet="/border.png" type="image/png" />
            <img
              src={borderImg || '/border.png'}
              alt="Empyrean Royal Toran Border"
              className="w-full min-w-full h-auto object-cover object-top block"
              style={{
                filter: 'drop-shadow(0 14px 28px rgba(11, 24, 57, 0.20))',
              }}
            />
          </picture>
          {/* Color Harmonization Gradient: Perfectly matches & dissolves top into Ribbon #0b1839 */}
          <div
            className="absolute inset-x-0 top-0 h-[36%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, #0b1839 0%, rgba(11, 24, 57, 0.82) 42%, rgba(11, 24, 57, 0) 100%)',
            }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* 
        1. Subtle Traditional Indian Jali Watermark Pattern
      */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.032]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0 L60 30 L30 60 L0 30 Z M30 10 L50 30 L30 50 L10 30 Z' fill='none' stroke='%23854d0e' stroke-width='1.2'/%3E%3Ccircle cx='30' cy='30' r='6' fill='none' stroke='%23854d0e' stroke-width='1'/%3E%3C/svg%3E")`,
          backgroundSize: '54px 54px',
        }}
        aria-hidden="true"
      />

      {/* 
        2. Golden Morning Halo Behind Heading
      */}
      <div
        className="absolute top-4 sm:top-8 left-1/2 -translate-x-1/2 w-[340px] sm:w-[540px] md:w-[700px] h-[340px] sm:h-[540px] md:h-[700px] rounded-full pointer-events-none z-10"
        style={{
          background:
            'radial-gradient(circle, rgba(245, 158, 11, 0.18) 0%, rgba(217, 119, 6, 0.08) 45%, transparent 70%)',
          filter: 'blur(40px)',
        }}
        aria-hidden="true"
      />

      {/* 
        3. Heading: "Artists"
      */}
      <div className="relative z-20 flex flex-col items-center text-center px-4 pt-4 sm:pt-6 md:pt-8 max-w-4xl mx-auto select-none">
        <img
          src="/artists-head.webp"
          alt="Artists"
          className="h-16 sm:h-20 md:h-24 lg:h-28 w-auto object-contain drop-shadow-[0_4px_18px_rgba(90,40,15,0.14)]"
        />
      </div>

      {/* 
        4. THREE GRAND HANGING SIGILS / BANNERS
      */}
      <div className="relative z-20 w-full max-w-[1300px] mx-auto px-2 mt-6 sm:mt-8 md:mt-6 mb-2 sm:mb-3 md:-translate-y-[5%] overflow-visible">
        <HangingSigilsWebGL />
      </div>

      <div className="relative z-20 flex justify-center mt-1 mb-6">
        <a
          href="/artists"
          className="inline-flex items-center justify-center px-8 py-3 rounded-sm bg-[#FFFDF7] text-[#3B1706] border border-[#C27803]/45 font-['Cinzel',Georgia,serif] tracking-[0.18em] uppercase text-xs sm:text-sm font-bold shadow-[0_6px_20px_rgba(90,40,15,0.12)] hover:bg-[#FEF3C7] hover:border-[#B45309] hover:-translate-y-0.5 transition-all duration-300"
        >
          Explore Artists
        </a>
      </div>

      {/* 
        5. Trikuta Mountain Layer (Transitional Geological Divider into Dark Sponsors Section)
      */}
      <div className="relative w-full min-w-full flex flex-col justify-end pointer-events-none select-none z-10 -mt-[22vw] sm:-mt-[24vw] md:-mt-[26vw] lg:-mt-[27vw] overflow-hidden">
        <div className="relative w-full min-w-full">
          <picture className="w-full min-w-full block">
            <source srcSet="/trikuta.png" type="image/png" />
            <img
              src={trikutaImg || '/trikuta.png'}
              alt="Trikuta Mountains Jammu"
              className="w-full min-w-full h-auto object-cover object-bottom block"
              style={{
                filter: `
                  contrast(1.08)
                  saturate(1.12)
                  drop-shadow(0 -10px 24px rgba(70, 25, 10, 0.18))
                `,
              }}
            />
          </picture>

          {/* Atmospheric Twilight & Foothill Mist Gradient */}
          <div
            className="absolute inset-x-0 bottom-0 h-[48%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, transparent 0%, rgba(15, 23, 42, 0.25) 25%, rgba(11, 24, 57, 0.70) 60%, #071026 100%)',
            }}
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
};
