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
import { ArtistsPage } from './components/ArtistsPage';
import { CinematicGallerySection } from './components/CinematicGallerySection';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { TicketsPage } from './components/TicketsPage';
import { AdminPage } from './components/AdminPage';
import { ScannerPage } from './components/ScannerPage';
import { HelpdeskPage } from './components/HelpdeskPage';
import { TicketsCorrectionPage } from './components/TicketsCorrectionPage';
import { QuickTicketsPage } from './components/QuickTicketsPage';
import { ThankYouPage } from './components/ThankYouPage';
import { updateDocumentSEO } from './utils/seo';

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
      path === '/tickets-correction' ||
      path.startsWith('/tickets-correction/') ||
      hash === '#tickets-correction' ||
      path === '/quick-tickets' ||
      path.startsWith('/quick-tickets/') ||
      hash === '#quick-tickets' ||
      path === '/thank-you' ||
      path.startsWith('/thank-you/') ||
      hash === '#thank-you' ||
      path === '/tickets' ||
      path.startsWith('/tickets/') ||
      hash === '#tickets' ||
      path === '/helpdesk' ||
      path.startsWith('/helpdesk/') ||
      hash === '#helpdesk' ||
      path === '/partners' ||
      hash === '#partners' ||
      path === '/artists' ||
      hash === '#artists';
    return !isSubRoute;
  });
  const [currentPage, setCurrentPage] = useState<'home' | 'partners' | 'artists' | 'tickets' | 'tickets-correction' | 'quick-tickets' | 'thank-you' | 'admin' | 'scanner' | 'helpdesk'>(() => {
    if (typeof window === 'undefined') return 'home';
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path === '/artists' || hash === '#artists') return 'artists';
    if (path === '/thank-you' || path.startsWith('/thank-you/') || hash === '#thank-you') return 'thank-you';
    if (path === '/tickets-correction' || path.startsWith('/tickets-correction/') || hash === '#tickets-correction') return 'tickets-correction';
    if (path === '/quick-tickets' || path.startsWith('/quick-tickets/') || hash === '#quick-tickets') return 'quick-tickets';
    if (path === '/helpdesk' || path.startsWith('/helpdesk/') || hash === '#helpdesk') return 'helpdesk';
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

  // Synchronize document SEO (title, description, canonical, OG, Twitter) on route/modal changes
  useEffect(() => {
    if (legalModalTab === 'privacy') {
      updateDocumentSEO('privacy');
    } else if (legalModalTab === 'terms') {
      updateDocumentSEO('terms');
    } else if (currentPage === 'partners') {
      updateDocumentSEO('partners');
    } else if (currentPage === 'artists') {
      updateDocumentSEO('artists');
    } else if (currentPage === 'tickets') {
      updateDocumentSEO('tickets');
    } else if (currentPage === 'admin') {
      updateDocumentSEO('admin');
    } else if (currentPage === 'scanner') {
      updateDocumentSEO('scanner');
    } else if (currentPage === 'helpdesk') {
      updateDocumentSEO('helpdesk');
    } else if (currentPage === 'tickets-correction') {
      updateDocumentSEO('tickets-correction');
    } else {
      updateDocumentSEO('home');
    }
  }, [currentPage, legalModalTab]);

  // Listen to browser navigation (back/forward buttons, hash changes, popstate)
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;

      if (path === '/tickets-correction' || path.startsWith('/tickets-correction/') || hash === '#tickets-correction') {
        setCurrentPage('tickets-correction');
      } else if (path === '/quick-tickets' || path.startsWith('/quick-tickets/') || hash === '#quick-tickets') {
        setCurrentPage('quick-tickets');
      } else if (path === '/thank-you' || path.startsWith('/thank-you/') || hash === '#thank-you') {
        setCurrentPage('thank-you');
      } else if (path === '/helpdesk' || path.startsWith('/helpdesk/') || hash === '#helpdesk') {
        setCurrentPage('helpdesk');
      } else if (path === '/scanner' || path.startsWith('/scanner/') || hash === '#scanner') {
        setCurrentPage('scanner');
      } else if (path === '/admin' || path.startsWith('/admin/') || hash === '#admin') {
        setCurrentPage('admin');
      } else if (path === '/tickets' || path.startsWith('/tickets/') || hash === '#tickets') {
        setCurrentPage('tickets');
      } else if (path === '/partners' || hash === '#partners') {
        setCurrentPage('partners');
      } else if (path === '/artists' || hash === '#artists') {
        setCurrentPage('artists');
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
        : currentPage === 'helpdesk'
        ? '/helpdesk'
        : currentPage === 'tickets-correction'
        ? '/tickets-correction'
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
    handleNavigate('thank-you');
  };

  const handleScrollToRibbon = () => {
    document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNavigate = (page: 'home' | 'partners' | 'artists' | 'tickets' | 'tickets-correction' | 'quick-tickets' | 'thank-you' | 'admin' | 'scanner' | 'helpdesk', section?: string) => {
    if (page === 'thank-you') {
      if (window.location.pathname !== '/thank-you') {
        window.history.pushState(null, '', '/thank-you');
      }
      setCurrentPage('thank-you');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (page === 'artists') {
      if (window.location.pathname !== '/artists') {
        window.history.pushState(null, '', '/artists');
      }
      setCurrentPage('artists');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (page === 'tickets-correction') {
      if (window.location.pathname !== '/tickets-correction') {
        window.history.pushState(null, '', '/tickets-correction');
      }
      setCurrentPage('tickets-correction');
    } else if (page === 'quick-tickets') {
      if (window.location.pathname !== '/quick-tickets') {
        window.history.pushState(null, '', '/quick-tickets');
      }
      setCurrentPage('quick-tickets');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (page === 'helpdesk') {
      if (window.location.pathname !== '/helpdesk') {
        window.history.pushState(null, '', '/helpdesk');
      }
      setCurrentPage('helpdesk');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (page === 'scanner') {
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

  const isUtilityPage =
    currentPage === 'tickets' ||
    currentPage === 'tickets-correction' ||
    currentPage === 'quick-tickets' ||
    currentPage === 'thank-you' ||
    currentPage === 'admin' ||
    currentPage === 'scanner' ||
    currentPage === 'helpdesk';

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
        {/* Persistent Festival Navbar: Hidden on dedicated /tickets, /admin, /scanner, /helpdesk & /artists views */}
        {!isUtilityPage && currentPage !== 'artists' && (
          <FestivalNavbar
            progress={heroProgress}
            prefersReducedMotion={prefersReducedMotion}
            onExploreClick={handleScrollToRibbon}
            onRegisterClick={handleOpenRegistration}
            currentPage={currentPage}
            onNavigate={handleNavigate}
          />
        )}

        {/* DEDICATED THANK YOU / SOLD OUT VIEW (/thank-you) */}
        {currentPage === 'thank-you' ? (
          <ThankYouPage onBackToHome={() => handleNavigate('home', 'top')} />
        ) : currentPage === 'quick-tickets' ? (
          <QuickTicketsPage
            onOpenTickets={() => handleNavigate('tickets')}
            onBackToHome={() => handleNavigate('home', 'top')}
          />
        ) : currentPage === 'tickets-correction' ? (
          <TicketsCorrectionPage
            onOpenTickets={() => handleNavigate('tickets')}
            onBackToHome={() => handleNavigate('home', 'top')}
          />
        ) : currentPage === 'helpdesk' ? (
          <HelpdeskPage
            onOpenTickets={() => handleNavigate('tickets')}
            onBackToHome={() => handleNavigate('home', 'top')}
          />
        ) : currentPage === 'scanner' ? (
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
        ) : currentPage === 'artists' ? (
          <ArtistsPage
            onBackToHome={() => handleNavigate('home', 'top')}
            onRegisterClick={handleOpenRegistration}
            onPartnersClick={() => handleNavigate('partners')}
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

      {/* 4. Global Fixed Screen Border: Present in hero entrance, fades out on first scroll (hidden on /tickets, /admin & /artists) */}
      {!isUtilityPage && currentPage !== 'artists' && (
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
      {welcomePopupOpen && currentPage === 'home' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Empyrean 2026 Announcement"
          onClick={() => setWelcomePopupOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#071026]/80 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[92vw] max-h-[88vh] animate-scaleUp"
          >
            <button
              type="button"
              onClick={() => setWelcomePopupOpen(false)}
              aria-label="Close announcement popup"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/75 hover:bg-black text-white border border-white/25 flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src="/hero/welcome-popup.webp"
              alt="IIM Jammu brings you to Empyrean - An Era Reimagined - 17 to 19 December"
              className="block max-h-[82vh] max-w-[90vw] w-auto h-auto object-contain rounded-2xl shadow-2xl border border-[#f8c12c]/35 select-none"
            />
            <a
              href="/thank-you"
              onClick={(e) => {
                e.preventDefault();
                setWelcomePopupOpen(false);
                handleOpenRegistration();
              }}
              aria-label="Register for Empyrean 2026"
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center justify-center transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <img
                src="/register.png"
                alt="Register Now"
                className="h-[72px] sm:h-[88px] w-auto object-contain select-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.7)]"
              />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
