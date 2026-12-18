import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Calendar,
  Search,
  HelpCircle,
  Megaphone,
  PhoneCall,
  ChevronDown,
  ChevronUp,
  Clock,
  ArrowLeft,
  Ticket,
  ShieldAlert,
  Navigation,
  Mail,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

export interface HelpdeskPageProps {
  onOpenTickets?: () => void;
  onBackToHome?: () => void;
}

type HelpdeskSectionId =
  | 'events'
  | 'schedule'
  | 'lost-found'
  | 'faqs'
  | 'announcements'
  | 'emergency';

interface NearbyEventItem {
  id: string;
  title: string;
  category: 'Cultural' | 'Sports' | 'Management' | 'Pronite';
  venue: string;
  time: string;
  day: string;
  distanceNote: string;
  zoneKeywords: string[];
}

interface ScheduleEntry {
  time: string;
  title: string;
  category: string;
  venue: string;
}

interface FaqEntry {
  q: string;
  a: string;
}

interface AnnouncementItem {
  id: string;
  title: string;
  time: string;
  pinned?: boolean;
  body: string;
}

const QUICK_SPOTS = [
  'Main Gate',
  'Main Stage / OAT',
  'Mandapam Auditorium',
  'Sports Complex',
  'Academic Block',
  'Food Court',
];

const NEARBY_EVENTS_CATALOG: NearbyEventItem[] = [
  {
    id: 'pronite-stage',
    title: 'Headline Pronite & Live Band Night',
    category: 'Pronite',
    venue: 'Main Stage / Open Air Theatre (OAT)',
    time: '7:00 PM – 10:30 PM',
    day: 'All 3 Nights (17–19 Dec)',
    distanceNote: 'Central fest arena',
    zoneKeywords: ['oat', 'stage', 'main stage', 'central', 'lawn', 'ground'],
  },
  {
    id: 'gate-checkin',
    title: 'Delegate Pass Wristband & QR Verification Desk',
    category: 'Cultural',
    venue: 'Main Gate Entry Plaza',
    time: '9:00 AM – 9:00 PM',
    day: '17–19 Dec',
    distanceNote: 'Entry checkpoint & helpdesk',
    zoneKeywords: ['gate', 'main gate', 'entry', 'parking', 'reception', 'registration'],
  },
  {
    id: 'audi-showcase',
    title: 'Flagship Cultural Showcases & Performing Arts',
    category: 'Cultural',
    venue: 'Mandapam Auditorium',
    time: '11:00 AM – 5:30 PM',
    day: '17–19 Dec',
    distanceNote: 'Indoor auditorium wing',
    zoneKeywords: ['audi', 'auditorium', 'mandapam', 'hall', 'indoor'],
  },
  {
    id: 'case-mgmt',
    title: 'National Management, Strategy & Case Finals',
    category: 'Management',
    venue: 'Academic Block Classrooms',
    time: '10:00 AM – 4:30 PM',
    day: '17–18 Dec',
    distanceNote: 'Academic wing',
    zoneKeywords: ['academic', 'classroom', 'block', 'library', 'seminar', 'mgmt'],
  },
  {
    id: 'sports-arena',
    title: 'Inter-College Sports & Track Fixtures',
    category: 'Sports',
    venue: 'IIM Jammu Sports Complex',
    time: '8:30 AM – 5:00 PM',
    day: '17–19 Dec',
    distanceNote: 'Sports courts & field',
    zoneKeywords: ['sports', 'complex', 'court', 'turf', 'field', 'badminton', 'basketball'],
  },
  {
    id: 'food-flea',
    title: 'Flea Market, Food Stalls & Informal Games',
    category: 'Cultural',
    venue: 'Food Court & Activity Alley',
    time: '10:30 AM – 10:00 PM',
    day: '17–19 Dec',
    distanceNote: 'Stalls & hangout zone',
    zoneKeywords: ['food', 'cafeteria', 'canteen', 'mess', 'flea', 'stall', 'hostel'],
  },
];

const SCHEDULE_BY_DAY: Record<1 | 2 | 3, { dateLabel: string; items: ScheduleEntry[] }> = {
  1: {
    dateLabel: 'Day 1 • Dec 17',
    items: [
      {
        time: '09:00 AM',
        title: 'Gate Check-In & Pass Scanning Opens',
        category: 'Entry',
        venue: 'Main Gate Entry Plaza',
      },
      {
        time: '10:30 AM',
        title: 'Opening Ceremony & Lighting of the Lamp',
        category: 'Keynote',
        venue: 'Mandapam Auditorium',
      },
      {
        time: '12:00 PM',
        title: 'Management Case Rounds & Domain Battles',
        category: 'Management',
        venue: 'Academic Block',
      },
      {
        time: '02:00 PM',
        title: 'Sports Qualifiers & Courtyard Games',
        category: 'Sports',
        venue: 'Sports Complex',
      },
      {
        time: '07:00 PM',
        title: 'Day 1 Cultural Evening & Pronite',
        category: 'Pronite',
        venue: 'Main Stage / OAT',
      },
    ],
  },
  2: {
    dateLabel: 'Day 2 • Dec 18',
    items: [
      {
        time: '09:00 AM',
        title: 'Sports Semi-Finals & Outdoor Fixtures',
        category: 'Sports',
        venue: 'Sports Complex',
      },
      {
        time: '11:00 AM',
        title: 'Flagship Dance, Music & Theatre Preliminaries',
        category: 'Cultural',
        venue: 'Mandapam Auditorium',
      },
      {
        time: '02:30 PM',
        title: 'B-School Strategy & Entrepreneurship Finals',
        category: 'Management',
        venue: 'Academic Block',
      },
      {
        time: '05:00 PM',
        title: 'Fashion Walk & Informal Arena Showcase',
        category: 'Cultural',
        venue: 'Main Stage / OAT',
      },
      {
        time: '07:30 PM',
        title: 'Day 2 Artist Pronite',
        category: 'Pronite',
        venue: 'Main Stage / OAT',
      },
    ],
  },
  3: {
    dateLabel: 'Day 3 • Dec 19',
    items: [
      {
        time: '09:30 AM',
        title: 'Sports Championship Finals',
        category: 'Sports',
        venue: 'Sports Complex',
      },
      {
        time: '12:00 PM',
        title: 'Grand Cultural Showdown & Finals',
        category: 'Cultural',
        venue: 'Mandapam Auditorium',
      },
      {
        time: '04:30 PM',
        title: 'Valedictory Ceremony & Prize Distribution',
        category: 'Closing',
        venue: 'Mandapam Auditorium',
      },
      {
        time: '07:30 PM',
        title: 'Grand Finale Headline Pronite',
        category: 'Pronite',
        venue: 'Main Stage / OAT',
      },
    ],
  },
};

const HELPDESK_FAQS: FaqEntry[] = [
  {
    q: 'How does QR ticket entry work at the gate?',
    a: 'Carry your Empyrean 2026 ticket PDF on your phone or as a printout along with a valid College/Govt photo ID. Volunteers at the Main Gate will scan your unique QR code once per valid fest day.',
  },
  {
    q: 'Can one QR code be scanned twice on the same day?',
    a: 'No. Each ticket QR can only be checked in once per day to prevent duplicate misuse. If you have a Couple or Buy 4 Get 1 FREE pass, all members in that group should enter together when scanned.',
  },
  {
    q: "I haven't received my ticket PDF yet. What should I do?",
    a: 'Open the Tickets page and tap "Check Ticket Status" using the email address you registered with. If it shows Verified and you still cannot find the email (check Spam/Promotions too), email founders@vesparsolutions.in.',
  },
  {
    q: 'What if I have a Day-specific pass vs an All-Access pass?',
    a: 'Day 1, Day 2, and Day 3 passes work only on their assigned day. All-Access, Couple Entry, Buy 4 Get 1 FREE, and Early Birds passes grant access across all 3 fest days (17–19 Dec).',
  },
  {
    q: 'Where can I get food, drinking water, and parking?',
    a: 'Drinking water stations are positioned near Mandapam Auditorium, Main Stage (OAT), and the Sports Complex. Food stalls operate in the Food Court until 10:00 PM. Visitor parking follows security guidance inside Jagti Campus.',
  },
];

const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'a1',
    title: 'Keep Photo ID + Ticket PDF Ready at Gates',
    time: 'Pinned • Entry Notice',
    pinned: true,
    body: 'Increase your phone screen brightness when scanning your ticket QR at the gate for instant verification. Valid College ID or Government ID is mandatory for entry.',
  },
  {
    id: 'a2',
    title: 'Evening Pronite Gate Entry Timing',
    time: 'Daily • 6:30 PM onwards',
    body: 'Doors for the Main Stage / OAT evening pronite open at 6:30 PM. Arrive early to avoid queues at security checks.',
  },
  {
    id: 'a3',
    title: 'Central Lost & Found Collection Point',
    time: 'Campus Desk • Open till 10:30 PM',
    body: 'All misplaced ID cards, keys, wallets, and electronics handed in across campus are logged at the Main Gate Security & Central Helpdesk.',
  },
];

function formatPlaceTitle(raw: string): string {
  const cleaned = raw.trim().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
  if (!cleaned) return 'IIM Jammu Jagti Campus';
  // Preserve explicit mixed-case strings like "OAT" or "Main Stage / OAT"
  if (/[A-Z]/.test(cleaned)) return cleaned;
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function resolvePlaceFromWindow(): string {
  if (typeof window === 'undefined') return 'IIM Jammu Jagti Campus';
  const params = new URLSearchParams(window.location.search);
  const queryPlace =
    params.get('place') ||
    params.get('location') ||
    params.get('zone') ||
    params.get('spot') ||
    params.get('loc');
  if (queryPlace && queryPlace.trim()) {
    return formatPlaceTitle(queryPlace);
  }

  const pathname = window.location.pathname;
  if (pathname.startsWith('/helpdesk/')) {
    const slug = decodeURIComponent(pathname.slice('/helpdesk/'.length)).replace(/\/+$/, '');
    if (slug) return formatPlaceTitle(slug);
  }

  return 'IIM Jammu Jagti Campus';
}

const PoweredByVespar: React.FC = () => (
  <div className="pt-6 pb-4 flex flex-col items-center justify-center select-none">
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
        className="h-10 w-auto object-contain"
      />
    </a>
  </div>
);

export const HelpdeskPage: React.FC<HelpdeskPageProps> = ({
  onOpenTickets,
  onBackToHome,
}) => {
  const [currentPlace, setCurrentPlace] = useState<string>(() => resolvePlaceFromWindow());
  const [activeSection, setActiveSection] = useState<HelpdeskSectionId>('events');
  const [scheduleDay, setScheduleDay] = useState<1 | 2 | 3>(1);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleSelectSpot = (spot: string) => {
    setCurrentPlace(spot);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('place', spot);
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  };

  // Prioritize events matching the scanned campus QR place
  const sortedNearbyEvents = useMemo(() => {
    const lowerPlace = currentPlace.toLowerCase();
    return [...NEARBY_EVENTS_CATALOG]
      .map((item) => {
        const isMatch = item.zoneKeywords.some((kw) => lowerPlace.includes(kw));
        return { item, isMatch };
      })
      .sort((a, b) => Number(b.isMatch) - Number(a.isMatch));
  }, [currentPlace]);

  const sections: {
    id: HelpdeskSectionId;
    label: string;
    shortDesc: string;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      id: 'events',
      label: 'Events Near You',
      shortDesc: 'Nearby stages & timings',
      icon: <Sparkles className="w-5 h-5" />,
      accentClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    },
    {
      id: 'schedule',
      label: 'Schedule',
      shortDesc: 'Day 1–3 timeline',
      icon: <Calendar className="w-5 h-5" />,
      accentClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    },
    {
      id: 'lost-found',
      label: 'Lost & Found',
      shortDesc: 'Report or claim items',
      icon: <Search className="w-5 h-5" />,
      accentClass: 'bg-purple-50 text-purple-700 border-purple-200/80',
    },
    {
      id: 'faqs',
      label: 'FAQs',
      shortDesc: 'Passes, gates & campus',
      icon: <HelpCircle className="w-5 h-5" />,
      accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    },
    {
      id: 'announcements',
      label: 'Official Announcements',
      shortDesc: 'Live fest updates',
      icon: <Megaphone className="w-5 h-5" />,
      accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    },
    {
      id: 'emergency',
      label: 'Emergency Contact Details',
      shortDesc: 'SOS, security & desk',
      icon: <PhoneCall className="w-5 h-5" />,
      accentClass: 'bg-red-50 text-red-700 border-red-200/80',
    },
  ];

  const mailLostFoundHref = `mailto:founders@vesparsolutions.in?subject=${encodeURIComponent(
    `[Lost & Found] Item near ${currentPlace}`
  )}&body=${encodeURIComponent(
    `Location scanned: ${currentPlace}\nItem description:\nApproximate time:\nYour name & mobile number:\n`
  )}`;

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 font-body antialiased selection:bg-[#0f172a] selection:text-white flex flex-col">
      {/* Compact Sticky Mobile-First Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex items-center gap-2 cursor-pointer focus:outline-none shrink-0"
              title="Back to Empyrean Website"
            >
              <img
                src="/assets/empyrean/logo-empyrean.webp"
                alt="Empyrean 2026"
                className="h-8 w-auto object-contain"
              />
            </button>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider shrink-0">
              Helpdesk
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenTickets && (
              <button
                type="button"
                onClick={onOpenTickets}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0f172a] hover:bg-black px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Passes</span>
              </button>
            )}
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                aria-label="Back to Fest Site"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Mobile-First Container */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-4 pb-8 space-y-4">
        {/* Location Hero Card ("You are at <Place Name>") */}
        <section
          aria-label="Your current campus location"
          className="rounded-2xl bg-gradient-to-br from-[#0b1839] via-[#10224f] to-[#17306b] text-white p-4 sm:p-5 shadow-md border border-[#f8c12c]/25"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#f8c12c]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>QR Helpdesk • IIM Jammu</span>
              </div>
              <p className="text-xs text-slate-300 mt-2">You are at</p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#f8c12c] shrink-0" />
                <span className="truncate">{currentPlace}</span>
              </h1>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Navigation className="w-5 h-5 text-[#f8c12c]" />
            </div>
          </div>

          {/* Horizontal Scroll Quick Spot Switcher */}
          <div className="mt-4 pt-3 border-t border-white/10">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300 mb-2">
              Explore Another Spot
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {QUICK_SPOTS.map((spot) => {
                const isSelected = currentPlace.toLowerCase() === spot.toLowerCase();
                return (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => handleSelectSpot(spot)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      isSelected
                        ? 'bg-[#f8c12c] text-[#0b1839] font-bold'
                        : 'bg-white/10 text-white/85 hover:bg-white/20'
                    }`}
                  >
                    {spot}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mobile-First 6-Option Quick Menu Grid */}
        <section aria-label="Helpdesk options">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {sections.map((sec) => {
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer flex flex-col justify-between min-h-[92px] ${
                    active
                      ? 'bg-[#0f172a] text-white border-[#0f172a] shadow-sm'
                      : 'bg-white text-slate-900 border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center border mb-2 ${
                      active
                        ? 'bg-white/15 text-[#f8c12c] border-white/15'
                        : sec.accentClass
                    }`}
                  >
                    {sec.icon}
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-bold leading-snug">
                      {sec.label}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 leading-tight ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {sec.shortDesc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Section Panel */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
          {/* 1. EVENTS NEAR YOU */}
          {activeSection === 'events' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Events Near You</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prioritized around <span className="font-semibold text-slate-700">{currentPlace}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {sortedNearbyEvents.map(({ item, isMatch }) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isMatch
                        ? 'bg-amber-50/55 border-amber-300/90'
                        : 'bg-slate-50/60 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {item.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          isMatch
                            ? 'bg-amber-100 text-amber-900 border border-amber-300/70'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        {isMatch ? 'Right Here / Closest' : item.category}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800">{item.venue}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {item.day} • {item.time}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. SCHEDULE */}
          {activeSection === 'schedule' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Fest Schedule</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Empyrean 2026 • 17th – 19th December
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {([1, 2, 3] as const).map((dayNum) => {
                  const active = scheduleDay === dayNum;
                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => setScheduleDay(dayNum)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0f172a] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Day {dayNum}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {SCHEDULE_BY_DAY[scheduleDay].dateLabel}
                </p>
                {SCHEDULE_BY_DAY[scheduleDay].items.map((slot, idx) => (
                  <div
                    key={`${slot.time}-${idx}`}
                    className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                  >
                    <div className="px-2 py-1 rounded-lg bg-[#0b1839] text-white text-[11px] font-bold tabular-nums shrink-0">
                      {slot.time}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {slot.title}
                        </h3>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                          {slot.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{slot.venue}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. LOST & FOUND */}
          {activeSection === 'lost-found' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Lost &amp; Found Desk</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Misplaced or found something near{' '}
                  <span className="font-semibold text-slate-700">{currentPlace}</span>?
                </p>
              </div>

              <div className="rounded-xl bg-purple-50/70 border border-purple-200/80 p-4 space-y-2.5 text-xs sm:text-sm text-slate-700">
                <p className="font-semibold text-purple-950 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-700 shrink-0" />
                  <span>Central Collection Point: Main Gate Security &amp; Helpdesk</span>
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside leading-relaxed">
                  <li>
                    <strong>Found an item?</strong> Hand it over to the nearest Empyrean volunteer or deposit it at the Main Gate Security cabin.
                  </li>
                  <li>
                    <strong>Lost something?</strong> Visit the Central Lost &amp; Found Desk with your College/Govt Photo ID to check logged items.
                  </li>
                  <li>
                    Keep your item description, last seen spot (<strong>{currentPlace}</strong>), and time ready.
                  </li>
                </ul>
              </div>

              <a
                href={mailLostFoundHref}
                className="w-full py-3 px-4 rounded-xl bg-[#0f172a] hover:bg-black text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Mail className="w-4 h-4" />
                <span>Report Lost / Found Item via Email</span>
              </a>
            </div>
          )}

          {/* 4. FAQS */}
          {activeSection === 'faqs' && (
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Frequently Asked Questions</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quick answers on passes, gate entry, and campus amenities
                </p>
              </div>

              <div className="space-y-2">
                {HELPDESK_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={faq.q}
                      className="rounded-xl border border-slate-200/90 bg-slate-50/40 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 transition-colors"
                        aria-expanded={isOpen}
                      >
                        <span className="text-xs sm:text-sm font-semibold text-slate-900">
                          {faq.q}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-3.5 pb-3.5 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-200/60 bg-white">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {onOpenTickets && (
                <button
                  type="button"
                  onClick={onOpenTickets}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:border-slate-900 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Go to Tickets &amp; Check Ticket Status</span>
                </button>
              )}
            </div>
          )}

          {/* 5. OFFICIAL ANNOUNCEMENTS */}
          {activeSection === 'announcements' && (
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Official Announcements</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified circulars from Team Empyrean 2026
                </p>
              </div>

              <div className="space-y-2.5">
                {ANNOUNCEMENTS.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 ${
                      item.pinned
                        ? 'bg-indigo-50/55 border-indigo-200'
                        : 'bg-slate-50/60 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          item.pinned
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        {item.time}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1.5">{item.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. EMERGENCY CONTACT DETAILS */}
          {activeSection === 'emergency' && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  <span>Emergency Contact Details</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tap any number to call immediately
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href="tel:112"
                  className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/75 hover:bg-red-100/80 p-3.5 transition-colors"
                >
                  <div>
                    <p className="text-xs font-bold text-red-900">National Emergency (All-in-One)</p>
                    <p className="text-[11px] text-red-700">Police, Fire &amp; Medical</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-bold tabular-nums">
                    112
                  </span>
                </a>

                <a
                  href="tel:108"
                  className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/75 hover:bg-red-100/80 p-3.5 transition-colors"
                >
                  <div>
                    <p className="text-xs font-bold text-red-900">Medical Ambulance</p>
                    <p className="text-[11px] text-red-700">Emergency Medical Response</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-bold tabular-nums">
                    108
                  </span>
                </a>

                <a
                  href="tel:100"
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-3.5 transition-colors"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">Police Helpline</p>
                    <p className="text-[11px] text-slate-500">Urgent Law &amp; Safety</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-[#0f172a] text-white text-sm font-bold tabular-nums">
                    100
                  </span>
                </a>

                <a
                  href="mailto:founders@vesparsolutions.in"
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-3.5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Organizing Committee</p>
                    <p className="text-[11px] text-slate-600 truncate">founders@vesparsolutions.in</p>
                  </div>
                  <span className="p-2 rounded-lg bg-[#0f172a] text-white shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                </a>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">On-Campus First Aid &amp; Security:</strong> For immediate on-ground assistance near{' '}
                <span className="font-semibold text-slate-800">{currentPlace}</span>, approach any volunteer wearing an official Empyrean lanyard or head directly to the Main Gate Security Room / Campus Medical Room.
              </div>
            </div>
          )}
        </section>

        <PoweredByVespar />
      </main>
    </div>
  );
};
