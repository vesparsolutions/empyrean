import React, { useEffect } from 'react';
import borderImg from '../assets/border.png';
import { FestivalFooter } from './FestivalFooter';

interface ArtistsPageProps {
  onBackToHome?: () => void;
  onRegisterClick?: (tier?: string) => void;
  onPartnersClick?: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenTerms?: () => void;
}

interface ArtistLineupDay {
  date: string;
  dayLabel: string;
  slots: {
    id: string;
    name: string;
    image: string;
  }[];
}

const ARTIST_LINEUP_DAYS: ArtistLineupDay[] = [
  {
    date: '17th Dec',
    dayLabel: 'Day 1 • Opening Pronite',
    slots: [
      {
        id: 'dec-17-1',
        name: 'Navjot Ahuja',
        image: '/artists/navjot.webp',
      },
      {
        id: 'dec-17-2',
        name: 'DJ Maxsmacks',
        image: '/artists/djmaxsmacks.webp',
      },
    ],
  },
  {
    date: '18th Dec',
    dayLabel: 'Day 2 • Star Night',
    slots: [
      {
        id: 'dec-18-1',
        name: 'DJ Dual Vibez',
        image: '/artists/djdualvibez.webp',
      },
      {
        id: 'dec-18-2',
        name: 'DJ Tarun Vijay',
        image: '/artists/djtarunvijay.webp',
      },
    ],
  },
  {
    date: '19th Dec',
    dayLabel: 'Day 3 • Grand Finale',
    slots: [
      {
        id: 'dec-19-1',
        name: 'B Praak',
        image: '/artists/bpraak.webp',
      },
      {
        id: 'dec-19-2',
        name: 'DJ Aeron',
        image: '/artists/djaeron.webp',
      },
    ],
  },
];

export const ArtistsPage: React.FC<ArtistsPageProps> = ({
  onRegisterClick,
  onPartnersClick,
  onOpenPrivacyPolicy,
  onOpenTerms,
}) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div
      className="relative min-h-screen w-full text-[#1e1b18] overflow-x-clip flex flex-col justify-between"
      style={{
        backgroundColor: '#FAF4E8',
        backgroundImage: `
          radial-gradient(circle at 50% 12%, rgba(254, 240, 199, 0.9) 0%, transparent 55%),
          radial-gradient(circle at 50% 45%, rgba(255, 237, 213, 0.65) 0%, transparent 55%),
          linear-gradient(to bottom, #FFFDF9 0%, #FAF3E5 35%, #F4E7CE 70%, #dfc8a5 88%, #071026 100%)
        `,
      }}
    >
      {/* Top Hanging Toran & Lanterns Suspension (same as Artists section) */}
      <div className="relative w-full pointer-events-none z-20 flex justify-center -mt-[5%]">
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
        </div>
      </div>

      {/* Subtle Mughal Jali Watermark Pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.032] z-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0 L60 30 L30 60 L0 30 Z M30 10 L50 30 L30 50 L10 30 Z' fill='none' stroke='%23854d0e' stroke-width='1.2'/%3E%3Ccircle cx='30' cy='30' r='6' fill='none' stroke='%23854d0e' stroke-width='1'/%3E%3C/svg%3E")`,
          backgroundSize: '54px 54px',
        }}
        aria-hidden="true"
      />

      {/* Main Content */}
      <main className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-8 sm:-mt-32 md:-mt-80 pb-20 sm:pb-28">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 flex flex-col items-center">
          <img
            src="/artists-head.webp"
            alt="Artists Lineup"
            className="h-16 sm:h-20 md:h-28 lg:h-32 w-auto object-contain drop-shadow-[0_4px_18px_rgba(90,40,15,0.14)]"
          />
          <p className="mt-2.5 text-sm sm:text-base text-[#573c22]/85 leading-relaxed">
            Three nights of electrifying live music, headline performances, and unforgettable campus energy at IIM Jammu.
          </p>
        </div>

        {/* 3 Equal Columns (17th Dec | 18th Dec | 19th Dec), each with 2 stacked artist cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10 items-start">
          {ARTIST_LINEUP_DAYS.map((day) => (
            <section key={day.date} aria-label={day.date} className="flex flex-col">
              {/* Grand Ornamental Date Header */}
              <div className="flex flex-col items-center text-center mb-5 pb-3.5 relative">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-[0.06em] text-[#1a0f05] drop-shadow-[0_2px_10px_rgba(120,53,15,0.12)]">
                  {day.date}
                </h2>
                <span className="mt-1 text-[11px] font-mono uppercase tracking-[0.22em] text-[#8c5214] font-semibold">
                  {day.dayLabel}
                </span>
              </div>

              {/* 2 Stacked Artist Cards */}
              <div className="flex flex-col gap-5">
                {day.slots.map((slot) => (
                  <div key={slot.id} className="flex flex-col">
                    <div className="group relative rounded-2xl border border-[#b45309]/25 bg-white/75 overflow-hidden shadow-[0_10px_30px_rgba(120,53,15,0.08)] hover:shadow-[0_16px_38px_rgba(120,53,15,0.16)] hover:border-[#b45309]/50 transition-all duration-300 aspect-[4/3]">
                      <img
                        src={slot.image}
                        alt={slot.name}
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />

                      {/* Desktop Hover Name Overlay (no date) */}
                      <div className="hidden md:flex absolute inset-0 bg-gradient-to-t from-[#0b1839]/90 via-[#0b1839]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 items-end p-5">
                        <h3 className="font-heading text-xl lg:text-2xl font-bold tracking-wide text-[#fff6e0] leading-tight">
                          {slot.name}
                        </h3>
                      </div>
                    </div>

                    {/* Mobile Always-Visible Name Below Picture */}
                    <h3 className="md:hidden mt-2.5 text-center font-heading text-lg font-bold tracking-wide text-[#1a0f05]">
                      {slot.name}
                    </h3>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>

      <FestivalFooter
        onPartnersClick={onPartnersClick}
        onRegisterClick={onRegisterClick}
        onOpenPrivacyPolicy={onOpenPrivacyPolicy}
        onOpenTerms={onOpenTerms}
      />
    </div>
  );
};
