import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { FestivalNavbar } from './components/FestivalNavbar';
import { EmpyreanHero } from './components/EmpyreanHero';
import { DiscoverEmpyrean } from './components/DiscoverEmpyrean';
import { EventsSection } from './components/EventsSection';
import { SponsorsSection } from './components/SponsorsSection';
import { VisitUsSection } from './components/VisitUsSection';
import { FestivalFooter } from './components/FestivalFooter';
import { RegistrationModal } from './components/RegistrationModal';
import { PartnersPage } from './components/PartnersPage';
import { CinematicGallerySection } from './components/CinematicGallerySection';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { TicketsPage } from './components/TicketsPage';
import { AdminPage } from './components/AdminPage';
import { ScannerPage } from './components/ScannerPage';
import { updateDocumentSEO } from './utils/seo';

function getTodayMidnightMs(): number {
  const target = new Date();
  target.setHours(24, 0, 0, 0);
  return target.getTime();
}

function getCountdownParts(targetMs: number, nowMs: number) {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return [
    { value: pad(days), label: 'DAYS' },
    { value: pad(hours), label: 'HRS' },
    { value: pad(minutes), label: 'MIN' },
    { value: pad(seconds), label: 'SEC' },
  ];
}

export function App() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<string>('Gold All-Access Pass');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [heroProgress, setHeroProgress] = useState(0);
  const [welcomePopupOpen, setWelcomePopupOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname;
    const hash = window.location.hash;
    const isSubRoute =
      path === '/scanner' ||
      path.startsWith('/scanner/') ||
      hash === '#scanner' ||
      path === '/admin' ||
      path.startsWith('/admin/') ||
      hash === '#admin' ||
      path === '/tickets' ||
      path.startsWith('/tickets/') ||
      hash === '#tickets' ||
      path === '/partners' ||
      hash === '#partners';
    return !isSubRoute;
  });
  const [midnightTargetMs] = useState<number>(() => getTodayMidnightMs());
  const [popupNowMs, setPopupNowMs] = useState<number>(() => Date.now());
  const [currentPage, setCurrentPage] = useState<'home' | 'partners' | 'tickets' | 'admin' | 'scanner'>(() => {
    if (typeof window === 'undefined') return 'home';
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path === '/scanner' || path.startsWith('/scanner/') || hash === '#scanner') return 'scanner';
    if (path === '/admin' || path.startsWith('/admin/') || hash === '#admin') return 'admin';
    if (path === '/tickets' || path.startsWith('/tickets/') || hash === '#tickets') return 'tickets';
    if (path === '/partners' || hash === '#partners') return 'partners';
    return 'home';
  });
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(() => {
    if (typeof window === 'undefined') return null;
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path === '/privacy' || hash === '#privacy' || hash === '#privacy-policy') return 'privacy';
    if (path === '/terms' || hash === '#terms' || hash === '#terms-of-service' || hash === '#terms-of-use') return 'terms';
    return null;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handleChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Tick popup countdown once per second while the announcement popup is open
  useEffect(() => {
    if (!welcomePopupOpen || currentPage !== 'home') return;
    const id = window.setInterval(() => {
      setPopupNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [welcomePopupOpen, currentPage]);

  // Synchronize document SEO (title, description, canonical, OG, Twitter) on route/modal changes
  useEffect(() => {
    if (legalModalTab === 'privacy') {
      updateDocumentSEO('privacy');
    } else if (legalModalTab === 'terms') {
      updateDocumentSEO('terms');
    } else if (currentPage === 'partners') {
      updateDocumentSEO('partners');
    } else if (currentPage === 'tickets') {
      updateDocumentSEO('tickets');
    } else if (currentPage === 'admin') {
      updateDocumentSEO('admin');
    } else if (currentPage === 'scanner') {
      updateDocumentSEO('scanner');
    } else {
      updateDocumentSEO('home');
    }
  }, [currentPage, legalModalTab]);

  // Listen to browser navigation (back/forward buttons, hash changes, popstate)
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;

      if (path === '/scanner' || path.startsWith('/scanner/') || hash === '#scanner') {
        setCurrentPage('scanner');
      } else if (path === '/admin' || path.startsWith('/admin/') || hash === '#admin') {
        setCurrentPage('admin');
      } else if (path === '/tickets' || path.startsWith('/tickets/') || hash === '#tickets') {
        setCurrentPage('tickets');
      } else if (path === '/partners' || hash === '#partners') {
        setCurrentPage('partners');
      } else {
        setCurrentPage('home');
      }

      if (path === '/privacy' || hash === '#privacy' || hash === '#privacy-policy') {
        setLegalModalTab('privacy');
      } else if (path === '/terms' || hash === '#terms' || hash === '#terms-of-service' || hash === '#terms-of-use') {
        setLegalModalTab('terms');
      } else {
        setLegalModalTab(null);
      }
    };

    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const handleCloseLegalModal = () => {
    setLegalModalTab(null);
    const targetPath =
      currentPage === 'partners'
        ? '/partners'
        : currentPage === 'tickets'
        ? '/tickets'
        : currentPage === 'admin'
        ? '/admin'
        : currentPage === 'scanner'
        ? '/scanner'
        : '/';
    if (window.location.pathname === '/privacy' || window.location.pathname === '/terms') {
      window.history.pushState(null, '', targetPath);
    } else if (
      window.location.hash === '#privacy' ||
      window.location.hash === '#privacy-policy' ||
      window.location.hash === '#terms' ||
      window.location.hash === '#terms-of-service' ||
      window.location.hash === '#terms-of-use'
    ) {
      window.history.replaceState(null, '', targetPath);
    }
  };

  const handleOpenLegalModal = (tab: LegalTab) => {
    window.history.pushState(null, '', `/${tab}`);
    setLegalModalTab(tab);
  };

  const handleOpenRegistration = (tier?: string) => {
    if (tier) setSelectedTier(tier);
    handleNavigate('tickets');
  };

  const handleScrollToRibbon = () => {
    document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNavigate = (page: 'home' | 'partners' | 'tickets' | 'admin' | 'scanner', section?: string) => {
    if (page === 'scanner') {
      if (window.location.pathname !== '/scanner') {
        window.history.pushState(null, '', '/scanner');
      }
      setCurrentPage('scanner');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (page === 'admin') {
      if (window.location.pathname !== '/admin') {
        window.history.pushState(null, '', '/admin');
      }
      setCurrentPage('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (page === 'tickets') {
      if (window.location.pathname !== '/tickets') {
        window.history.pushState(null, '', '/tickets');
      }
      setCurrentPage('tickets');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (page === 'partners') {
      if (window.location.pathname !== '/partners') {
        window.history.pushState(null, '', '/partners');
      }
      setCurrentPage('partners');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (window.location.pathname !== '/') {
        window.history.pushState(null, '', '/');
      }
      window.location.hash = '';
      setCurrentPage('home');
      if (section === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (section === 'artists') {
        setTimeout(() => {
          document.getElementById('artists')?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else if (section === 'events') {
        setTimeout(() => {
          document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else if (section === 'gallery' || section === 'aftermovie' || section === 'memories') {
        setTimeout(() => {
          document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else if (section === 'experience') {
        setTimeout(() => {
          window.scrollTo({ top: window.innerHeight * 0.45, behavior: 'smooth' });
        }, 150);
      } else if (section === 'sponsors') {
        setTimeout(() => {
          document.getElementById('sponsors')?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else if (section === 'visit-us' || section === 'visitus') {
        setTimeout(() => {
          document.getElementById('visit-us')?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      }
    }
  };

  const isUtilityPage = currentPage === 'tickets' || currentPage === 'admin' || currentPage === 'scanner';

  return (
    <div
      className={`relative min-h-screen ${
        isUtilityPage
          ? 'bg-white text-slate-900'
          : currentPage === 'partners'
          ? 'bg-[#FAF5EB] text-[#f8fafc]'
          : 'bg-[#0b1839] text-[#f8fafc]'
      } font-body selection:bg-[#f8c12c] selection:text-[#0b1839]`}
    >
      {/* Main Experience: Direct Instant Load with No Preloader Screen */}
      <main id="main-content" className="relative w-full">
        {/* Persistent Festival Navbar: Hidden on dedicated /tickets, /admin & /scanner views */}
        {!isUtilityPage && (
          <FestivalNavbar
            progress={heroProgress}
            prefersReducedMotion={prefersReducedMotion}
            onExploreClick={handleScrollToRibbon}
            onRegisterClick={handleOpenRegistration}
            currentPage={currentPage}
            onNavigate={handleNavigate}
          />
        )}

        {/* DEDICATED GATE QR SCANNER VIEW (/scanner) */}
        {currentPage === 'scanner' ? (
          <ScannerPage
            onOpenAdmin={() => handleNavigate('admin')}
            onBackToTickets={() => handleNavigate('tickets')}
            onBackToHome={() => handleNavigate('home', 'top')}
          />
        ) : currentPage === 'admin' ? (
          <AdminPage
            onOpenScanner={() => handleNavigate('scanner')}
            onBackToTickets={() => handleNavigate('tickets')}
            onBackToHome={() => handleNavigate('home', 'top')}
          />
        ) : currentPage === 'tickets' ? (
          <TicketsPage
            onBackToHome={() => handleNavigate('home', 'top')}
            onOpenPrivacyPolicy={() => handleOpenLegalModal('privacy')}
            onOpenTerms={() => handleOpenLegalModal('terms')}
          />
        ) : currentPage === 'partners' ? (
          <PartnersPage
            onBackToHome={() => handleNavigate('home')}
            onRegisterClick={handleOpenRegistration}
            onOpenPrivacyPolicy={() => handleOpenLegalModal('privacy')}
            onOpenTerms={() => handleOpenLegalModal('terms')}
          />
        ) : (
          /* HOME LANDING VIEW */
          <>
            {/* Section 1: Grand Hero with Scroll-Driven Transition */}
            <EmpyreanHero
              onProgressChange={setHeroProgress}
              onExploreClick={handleScrollToRibbon}
              prefersReducedMotion={prefersReducedMotion}
            />

              {/* Section 2: Complete Cinematic Video + Dual-Row Infinite Photo Gallery (Moments & Reveries) */}
              <CinematicGallerySection
                prefersReducedMotion={prefersReducedMotion}
                onRegisterClick={handleOpenRegistration}
              />

              {/* Section 3: Discover Empyrean (Artists Section with Trikuta Mountain) */}
              <DiscoverEmpyrean
                onRegisterClick={handleOpenRegistration}
                isRibbonActive={heroProgress >= 0.5}
              />

              {/* Section 4: Events Section (Cultural, Sports, Management) — Dark navy continuation of the mountains */}
              <EventsSection
                onRegisterClick={handleOpenRegistration}
              />

              {/* Section 5: Our Sponsors Section (Light Parchment Background with Rotating Sponsors) */}
              <SponsorsSection
                onViewPartners={() => handleNavigate('partners')}
                onRegisterClick={handleOpenRegistration}
              />

              {/* Section 5: Visit Us (Google Maps & IIM Jammu Jagti Campus Directions) */}
              <VisitUsSection />

              {/* Section 6: Grand Festival Footer */}
              <FestivalFooter
                onPartnersClick={() => handleNavigate('partners')}
                onRegisterClick={handleOpenRegistration}
                onOpenPrivacyPolicy={() => handleOpenLegalModal('privacy')}
                onOpenTerms={() => handleOpenLegalModal('terms')}
              />
            </>
          )}
        </main>

      {/* 4. Global Fixed Screen Border: Present in hero entrance, fades out on first scroll (hidden on /tickets & /admin) */}
      {!isUtilityPage && (
        <div
          className="fixed inset-0 pointer-events-none z-40 overflow-hidden transition-opacity duration-500 ease-out"
          style={{
            opacity: Math.max(0, 1 - heroProgress * 2.5),
            display: heroProgress >= 0.99 ? 'none' : 'block',
          }}
          aria-hidden="true"
        >
          <img
            src="/hero/screen-border.webp"
            alt=""
            className="w-full h-full object-fill pointer-events-none select-none"
            draggable={false}
          />
        </div>
      )}

      {/* 3. Interactive Registration Modal */}
      <RegistrationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultTier={selectedTier}
      />

      {/* 5. Legal Modal (Privacy Policy & Terms of Service) */}
      <LegalModal
        isOpen={legalModalTab !== null}
        activeTab={legalModalTab || 'privacy'}
        onClose={handleCloseLegalModal}
        onTabChange={(tab) => {
          window.history.replaceState(null, '', `/${tab}`);
          setLegalModalTab(tab);
        }}
      />

      {/* 6. Welcome Poster Popup on Landing */}
      {welcomePopupOpen && currentPage === 'home' && (() => {
        const countdownParts = getCountdownParts(midnightTargetMs, popupNowMs);
        // Exact horizontal bounds (%) of the 4 yellow-outlined squares in welcome-popup.webp (656x1024)
        const boxSpecs = [
          { left: '21.95%', width: '12.27%' },
          { left: '37.88%', width: '10.97%' },
          { left: '52.29%', width: '10.97%' },
          { left: '66.84%', width: '11.06%' },
        ];

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Empyrean 2026 Announcement"
            onClick={() => setWelcomePopupOpen(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#071026]/80 backdrop-blur-sm animate-fadeIn"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative animate-scaleUp"
              style={{
                width: 'min(90vw, calc(85vh * 656 / 1024))',
                containerType: 'inline-size',
              }}
            >
              <button
                type="button"
                onClick={() => setWelcomePopupOpen(false)}
                aria-label="Close announcement popup"
                className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/75 hover:bg-black text-white border border-white/25 flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <img
                src="/hero/welcome-popup.webp"
                alt="IIM Jammu brings you to Empyrean - An Era Reimagined - Early Bird Passes Ending Today"
                className="block w-full h-auto object-contain rounded-2xl shadow-2xl border border-[#f8c12c]/35 select-none"
              />

              {/* Live Countdown to Today Midnight aligned into the 4 poster squares */}
              {countdownParts.map((part, idx) => (
                <div
                  key={part.label}
                  aria-label={`${part.value} ${part.label}`}
                  className="pointer-events-none absolute z-10 flex flex-col items-center justify-center leading-none select-none"
                  style={{
                    left: boxSpecs[idx].left,
                    width: boxSpecs[idx].width,
                    top: 'calc(59.7% + 15px)',
                    height: '10.5%',
                  }}
                >
                  <span
                    className="font-bold tabular-nums text-[#5a120d]"
                    style={{
                      fontSize: 'clamp(14px, 5.4cqw, 28px)',
                      textShadow: '0 1px 0 rgba(255,235,175,0.55)',
                    }}
                  >
                    {part.value}
                  </span>
                  <span
                    className="font-bold tracking-wider text-[#6e1a13]/85 mt-0.5"
                    style={{ fontSize: 'clamp(6px, 1.8cqw, 10px)' }}
                  >
                    {part.label}
                  </span>
                </div>
              ))}

              {/* Register Button aligned in place of the red plaque */}
              <a
                href="/tickets"
                onClick={(e) => {
                  e.preventDefault();
                  setWelcomePopupOpen(false);
                  handleOpenRegistration();
                }}
                aria-label="Register for Empyrean 2026"
                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer"
                style={{
                  top: 'calc(80.42% - 15px)',
                  width: '54%',
                }}
              >
                <img
                  src="/register.png"
                  alt="Register Now"
                  className="w-full h-auto object-contain select-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                />
              </a>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default App;
