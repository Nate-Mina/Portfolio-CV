import React, { Component, useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { jekyllThemes, profileData } from './data/profileData';
import { JekyllTheme, PortfolioTabId } from './types';
import { Header } from './components/Header';
import { BioLinks } from './components/BioLinks';
import type { HireInquiryType } from './components/HireMePage';
import { Footer } from './components/Footer';
import { ToastProvider } from './context/ToastContext';
import { ToastContainer } from './components/Toast';

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 3,
  delayMs = 500
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}

interface TabErrorBoundaryProps {
  children: React.ReactNode;
  resetKey: string;
}

interface TabErrorBoundaryState {
  hasError: boolean;
  message: string;
}

const BaseComponent = Component as unknown as {
  new (props: TabErrorBoundaryProps): {
    props: TabErrorBoundaryProps;
    state: TabErrorBoundaryState;
    setState: (state: Partial<TabErrorBoundaryState>) => void;
  };
};

class TabErrorBoundary extends BaseComponent {
  constructor(props: TabErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): TabErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unable to load this section.',
    };
  }

  componentDidUpdate(prevProps: TabErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto my-12 p-6 rounded-2xl bg-slate-900/90 border border-slate-800 text-center space-y-4 shadow-xl">
          <p className="text-sm font-mono font-bold text-slate-100">
            Could not load this view right now.
          </p>
          <p className="text-xs font-mono text-slate-400 break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold cursor-pointer transition-colors"
          >
            Reload View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const AboutMePage = lazyWithRetry(() =>
  import('./components/AboutMePage').then((m) => ({ default: m.AboutMePage }))
);
const CvResume = lazyWithRetry(() =>
  import('./components/CvResume').then((m) => ({ default: m.CvResume }))
);
const PureComputersPage = lazyWithRetry(() =>
  import('./components/PureComputersPage').then((m) => ({ default: m.PureComputersPage }))
);
const PortfolioWorksPage = lazyWithRetry(() =>
  import('./components/PortfolioWorksPage').then((m) => ({ default: m.PortfolioWorksPage }))
);
const MusicPage = lazyWithRetry(() =>
  import('./components/MusicPage').then((m) => ({ default: m.MusicPage }))
);
const HireMePage = lazyWithRetry(() =>
  import('./components/HireMePage').then((m) => ({ default: m.HireMePage }))
);
const TerminalModal = lazyWithRetry(() =>
  import('./components/TerminalModal').then((m) => ({ default: m.TerminalModal }))
);
const QrCodeModal = lazyWithRetry(() =>
  import('./components/QrCodeModal').then((m) => ({ default: m.QrCodeModal }))
);
const PhotoCarouselModal = lazyWithRetry(() =>
  import('./components/PhotoCarouselModal').then((m) => ({ default: m.PhotoCarouselModal }))
);
const AIAssistantWidget = lazyWithRetry(() =>
  import('./components/assistant/AIAssistantWidget').then((m) => ({ default: m.AIAssistantWidget }))
);

const TabLoadingFallback: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-xs font-mono text-slate-400">
    <div className="w-6 h-6 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
    <span>Loading view...</span>
  </div>
);

const VALID_TABS: PortfolioTabId[] = ['links', 'about', 'purecomp', 'portfolio', 'music', 'resume', 'cases', 'hire'];

const HASH_ALIASES: Record<string, PortfolioTabId> = {
  links: 'links',
  bio: 'links',
  about: 'about',
  'about-me': 'about',
  purecomp: 'purecomp',
  'pure-computers': 'purecomp',
  portfolio: 'portfolio',
  works: 'portfolio',
  music: 'music',
  resume: 'resume',
  cv: 'resume',
  cases: 'cases',
  hire: 'hire',
  'hire-me': 'hire',
  contact: 'hire',
  'contact-me': 'hire',
  'custom-portfolio': 'hire',
};

function getInitialTabFromUrl(): PortfolioTabId {
  if (typeof window === 'undefined') return 'links';
  const params = new URLSearchParams(window.location.search);
  const queryTab = params.get('tab')?.toLowerCase();
  if (queryTab && HASH_ALIASES[queryTab]) return HASH_ALIASES[queryTab];
  const hashKey = window.location.hash.replace(/^#/, '').toLowerCase();
  if (hashKey && HASH_ALIASES[hashKey]) return HASH_ALIASES[hashKey];
  return 'links';
}

export default function App() {
  const [currentTheme, setCurrentTheme] = useState<JekyllTheme>(() => {
    try {
      const savedId = localStorage.getItem('nate_selected_theme');
      const matched = jekyllThemes.find((t) => t.id === savedId);
      if (matched) return matched;
    } catch {
      // Ignore storage errors
    }
    return jekyllThemes[0];
  });
  const [activeTab, setActiveTabState] = useState<PortfolioTabId>(getInitialTabFromUrl);
  const [hirePreset, setHirePreset] = useState<HireInquiryType>('contract');
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [qrModalData, setQrModalData] = useState<{ isOpen: boolean; url?: string; title?: string }>({
    isOpen: false,
  });
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [assistantLaunchNonce, setAssistantLaunchNonce] = useState(0);

  useEffect(() => {
    const mode = currentTheme.isLight ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.setAttribute('data-theme-id', currentTheme.id);
    document.documentElement.style.colorScheme = mode;
    try {
      localStorage.setItem('nate_selected_theme', currentTheme.id);
    } catch {
      // Ignore storage errors
    }
  }, [currentTheme]);

  const setActiveTab = useCallback((tab: PortfolioTabId) => {
    setActiveTabState(tab);
    if (tab === 'purecomp') {
      setAssistantLaunchNonce((n) => n + 1);
    }
    if (typeof window !== 'undefined') {
      const targetHash = tab === 'links' ? '' : `#${tab}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash || window.location.pathname + window.location.search);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const hashKey = window.location.hash.replace(/^#/, '').toLowerCase();
      if (!hashKey) {
        setActiveTabState('links');
      } else if (HASH_ALIASES[hashKey] && VALID_TABS.includes(HASH_ALIASES[hashKey])) {
        setActiveTabState(HASH_ALIASES[hashKey]);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Warm the CV & Resume module quietly after initial paint so switching tabs is instant
  useEffect(() => {
    const timer = setTimeout(() => {
      import('./components/CvResume').catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const handleOpenQr = (url?: string, title?: string) => {
    setQrModalData({
      isOpen: true,
      url: url || 'https://www.PureComp.Net',
      title: title || 'Pure Computers Official Hub',
    });
  };

  return (
    <ToastProvider>
      <div
        data-theme={currentTheme.isLight ? 'light' : 'dark'}
        data-theme-id={currentTheme.id}
        className={`min-h-screen ${currentTheme.bgClass} ${currentTheme.textPrimary} flex flex-col font-sans transition-colors duration-300 selection:bg-emerald-500 ${
          currentTheme.isLight ? 'selection:text-white' : 'selection:text-slate-950'
        }`}
      >
      {/* Top Header & Jekyll Theme Switcher */}
      <Header
        currentTheme={currentTheme}
        onSelectTheme={setCurrentTheme}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenTerminal={() => setIsTerminalOpen(true)}
        onOpenQr={() => handleOpenQr('https://www.PureComp.Net', 'Pure Computers Official Hub')}
        onOpenGallery={() => setIsGalleryOpen(true)}
        onOpenHire={(preset = 'contract') => {
          setHirePreset(preset);
          setActiveTab('hire');
        }}
      />

      {/* Main Container */}
      <main className="flex-1 w-full">
        {activeTab === 'links' && (
          <BioLinks
            currentTheme={currentTheme}
            onOpenQr={() => handleOpenQr()}
            onOpenTerminal={() => setIsTerminalOpen(true)}
            onOpenGallery={() => setIsGalleryOpen(true)}
            onOpenCustomQr={(url, title) => handleOpenQr(url, title)}
          />
        )}

        <TabErrorBoundary resetKey={activeTab}>
          <Suspense fallback={<TabLoadingFallback />}>
            {activeTab === 'about' && (
              <AboutMePage
                currentTheme={currentTheme}
                onOpenTerminal={() => setIsTerminalOpen(true)}
                onOpenQr={() => handleOpenQr()}
                onOpenGallery={() => setIsGalleryOpen(true)}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'purecomp' && (
              <PureComputersPage
                currentTheme={currentTheme}
                onOpenTerminal={() => setIsTerminalOpen(true)}
              />
            )}

            {activeTab === 'portfolio' && (
              <PortfolioWorksPage
                currentTheme={currentTheme}
                onOpenTerminal={() => setIsTerminalOpen(true)}
              />
            )}

            {activeTab === 'music' && (
              <MusicPage
                currentTheme={currentTheme}
                onOpenTerminal={() => setIsTerminalOpen(true)}
                onOpenCustomQr={(url, title) => handleOpenQr(url, title)}
              />
            )}

            {activeTab === 'resume' && (
              <CvResume
                currentTheme={currentTheme}
                onOpenTerminal={() => setIsTerminalOpen(true)}
                onOpenGallery={() => setIsGalleryOpen(true)}
              />
            )}

            {activeTab === 'hire' && (
              <HireMePage
                currentTheme={currentTheme}
                initialInquiryType={hirePreset}
                onNavigateTab={setActiveTab}
              />
            )}
          </Suspense>
        </TabErrorBoundary>

        {activeTab === 'cases' && (
          <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-mono font-bold text-slate-100">
                Proven Metrics &amp; Selected Case Studies
              </h2>
              <p className="text-sm font-mono text-slate-400">
                Detailed breakdowns of industrial process optimization, custom hardware engineering, and AI pipelines
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {profileData.caseStudies.map((cs) => (
                <div
                  key={cs.id}
                  className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4 shadow-xl`}
                >
                  <div className="text-xs font-mono uppercase text-emerald-400 font-bold">
                    {cs.category}
                  </div>
                  <h3 className="text-lg font-mono font-bold text-slate-100">
                    {cs.title}
                  </h3>
                  <p className="text-xs font-sans text-slate-300 leading-relaxed">
                    {cs.description}
                  </p>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <div className="text-xs font-mono text-slate-400">{cs.metricLabel}</div>
                    <div className="text-3xl font-mono font-bold text-emerald-400">{cs.metricValue}</div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1">{cs.formula}</div>
                  </div>

                  <p className="text-xs font-sans text-slate-400 italic">
                    &ldquo;{cs.impactText}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Terminal Command Modal (loaded on demand) */}
      {isTerminalOpen && (
        <Suspense fallback={null}>
          <TerminalModal
            isOpen={isTerminalOpen}
            onClose={() => setIsTerminalOpen(false)}
            activeThemeName={currentTheme.name}
          />
        </Suspense>
      )}

      {/* QR Code Sharing Modal (loaded on demand) */}
      {qrModalData.isOpen && (
        <Suspense fallback={null}>
          <QrCodeModal
            isOpen={qrModalData.isOpen}
            onClose={() => setQrModalData({ isOpen: false })}
            url={qrModalData.url}
            title={qrModalData.title}
          />
        </Suspense>
      )}

      {/* Profile Photo Gallery Carousel Modal (loaded on demand) */}
      {isGalleryOpen && (
        <Suspense fallback={null}>
          <PhotoCarouselModal
            isOpen={isGalleryOpen}
            onClose={() => setIsGalleryOpen(false)}
            photos={profileData.galleryPhotos || []}
          />
        </Suspense>
      )}

        {/* Nate Mina AI Voice & Chatbot Assistant */}
        <Suspense fallback={null}>
          <AIAssistantWidget
            currentTheme={currentTheme}
            activeTab={activeTab}
            pureCompLaunchNonce={assistantLaunchNonce}
          />
        </Suspense>

        {/* Global Toast Container */}
        <ToastContainer />

        {/* Footer */}
        <Footer
          currentTheme={currentTheme}
          onOpenTerminal={() => setIsTerminalOpen(true)}
        />
      </div>
    </ToastProvider>
  );
}
