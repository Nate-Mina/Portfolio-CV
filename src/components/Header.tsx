import React, { useState, useRef, useEffect } from 'react';
import {
  Terminal,
  QrCode,
  Download,
  Sparkles,
  Check,
  Briefcase,
  ArrowRight,
  ChevronDown,
  Sun,
  Moon,
} from 'lucide-react';
import { JekyllTheme, PortfolioTabId } from '../types';
import { jekyllThemes, profileData } from '../data/profileData';
import { handleImageError } from '../utils/imageUtils';
import { exportCvPdf } from '../utils/exportPdfCv';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  currentTheme: JekyllTheme;
  onSelectTheme: (theme: JekyllTheme) => void;
  activeTab: PortfolioTabId;
  setActiveTab: (tab: PortfolioTabId) => void;
  onOpenTerminal: () => void;
  onOpenQr: () => void;
  onOpenGallery?: () => void;
  onOpenHire?: (preset?: 'employer' | 'contract' | 'portfolio_build') => void;
}

const NAV_TABS: { id: PortfolioTabId; label: string; activeClass?: string }[] = [
  { id: 'links', label: 'Link In Bio' },
  { id: 'resume', label: 'CV & Resume' },
  { id: 'purecomp', label: 'Pure Computers' },
  { id: 'portfolio', label: 'Portfolio / Works' },
  { id: 'music', label: 'Music & Podcasts', activeClass: 'bg-red-600 text-white shadow-sm font-semibold' },
  { id: 'cases', label: 'Case Studies' },
  { id: 'about', label: 'About Me', activeClass: 'bg-purple-600 text-white shadow-sm font-semibold' },
  { id: 'hire', label: 'Contact Me' },
];

export const Header: React.FC<HeaderProps> = ({
  currentTheme,
  onSelectTheme,
  activeTab,
  setActiveTab,
  onOpenTerminal,
  onOpenQr,
  onOpenGallery,
  onOpenHire,
}) => {
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [isGlowing, setIsGlowing] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const themePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsGlowing(true);
    const timer = setTimeout(() => setIsGlowing(false), 700);
    return () => clearTimeout(timer);
  }, [currentTheme.id]);

  useEffect(() => {
    if (!showThemePicker) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (themePickerRef.current && !themePickerRef.current.contains(event.target as Node)) {
        setShowThemePicker(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowThemePicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showThemePicker]);

  useEffect(() => {
    const updateHeaderHeight = () => {
      if (headerRef.current) {
        const height = headerRef.current.offsetHeight;
        document.documentElement.style.setProperty('--portfolio-header-height', `${height}px`);
      }
    };

    updateHeaderHeight();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && headerRef.current) {
      resizeObserver = new ResizeObserver(updateHeaderHeight);
      resizeObserver.observe(headerRef.current);
    }

    window.addEventListener('resize', updateHeaderHeight);
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', updateHeaderHeight);
    };
  }, []);

  const handleExportCvPdf = async () => {
    try {
      await exportCvPdf();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2500);
    } catch (err) {
      console.error('Failed to export PDF CV:', err);
    }
  };

  return (
    <>
      {/* Shortened 1-line promo banner */}
      <div className="w-full shrink-0 bg-gradient-to-r from-emerald-950 via-slate-900 to-sky-950 border-b border-emerald-500/30 promo-banner-preserve">
        <div className="max-w-7xl mx-auto px-3 py-1 flex items-center justify-center">
          <button
            type="button"
            onClick={() => (onOpenHire ? onOpenHire('portfolio_build') : setActiveTab('hire'))}
            className="text-[11px] sm:text-xs font-mono text-emerald-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer group truncate"
          >
            <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="truncate">
              Custom Interactive CV from <strong className="text-white">$20</strong> &mdash; Call/Text{' '}
              <span className="underline decoration-emerald-400/70 underline-offset-2 font-semibold text-white">
                (585) 484-1764
              </span>
            </span>
            <ArrowRight className="w-3 h-3 text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </div>
      </div>

      <header
        id="portfolio-main-header"
        ref={headerRef}
        className="w-full shrink-0 border-b border-edge-strong bg-header-bg backdrop-blur-md sticky top-0 z-40 transition-colors duration-200"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex flex-col gap-2">
          {/* Row 1: Brand + Right Action Tools */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onOpenGallery}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-tr from-emerald-500 to-sky-500 p-0.5 shadow-sm cursor-pointer group hover:scale-105 transition-transform relative shrink-0"
                title={`View photo gallery (${profileData.galleryPhotos?.length || 0} photos)`}
              >
                <img
                  src={profileData.avatarUrl}
                  alt={profileData.name}
                  data-filename="MAIN.jpg"
                  className="w-full h-full object-cover rounded-[6px]"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageError(e, 'MAIN.jpg')}
                />
              </button>
              <div className="min-w-0">
                <h1 className="text-xs sm:text-sm font-mono font-bold text-ink tracking-tight truncate">
                  {profileData.name}
                </h1>
                <p className="text-[10px] sm:text-[11px] text-ink-muted font-mono truncate max-w-[180px] sm:max-w-sm">
                  {profileData.title}
                </p>
              </div>
            </div>

            {/* Tightened Action Toolbar */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => (onOpenHire ? onOpenHire('contract') : setActiveTab('hire'))}
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-colors shadow-sm cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'hire'
                    ? 'bg-emerald-600 text-white border border-emerald-500'
                    : 'bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white border border-emerald-500/40'
                }`}
                title="Hire Nathaniel Mina or Request a Custom Portfolio"
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span>Hire Me</span>
              </button>

              <button
                type="button"
                onClick={onOpenTerminal}
                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-emerald-700 dark:text-emerald-400 border border-edge text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Open CLI Terminal"
              >
                <Terminal className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">CLI</span>
              </button>

              <PWAInstallButton />

              <button
                type="button"
                onClick={onOpenQr}
                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-sky-700 dark:text-sky-400 border border-edge text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Share via QR Code"
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">QR</span>
              </button>

              {/* Themes Dropdown */}
              <div className="relative" ref={themePickerRef}>
                <button
                  type="button"
                  onClick={() => setShowThemePicker((prev) => !prev)}
                  aria-expanded={showThemePicker}
                  aria-haspopup="listbox"
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-ink border border-edge-strong text-[11px] font-mono font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isGlowing ? 'ring-2 ring-emerald-500/60 border-emerald-500' : ''
                  }`}
                  title={`Current theme: ${currentTheme.name} — Switch light or dark themes`}
                >
                  {currentTheme.isLight ? (
                    <Sun className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  )}
                  <span className="hidden sm:inline">Themes</span>
                  <ChevronDown
                    className={`w-3 h-3 opacity-75 transition-transform duration-200 ${
                      showThemePicker ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showThemePicker && (
                  <div
                    role="listbox"
                    aria-label="Theme Selections"
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-edge-strong bg-surface-elevated text-ink p-2 shadow-2xl z-50"
                  >
                    <div className="flex items-center justify-between px-2 py-1 border-b border-edge mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-ink-muted">
                        Themes
                      </span>
                      <span className="text-[10px] font-mono text-accent-ink font-semibold truncate max-w-[125px]">
                        {currentTheme.name}
                      </span>
                    </div>

                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Sun className="w-3 h-3" />
                      <span>Light Mode</span>
                    </div>
                    <div className="space-y-0.5 mb-1.5">
                      {jekyllThemes
                        .filter((t) => t.isLight)
                        .map((theme) => (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                              onSelectTheme(theme);
                              setShowThemePicker(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors flex items-center justify-between cursor-pointer ${
                              currentTheme.id === theme.id
                                ? 'bg-accent-soft text-accent-ink font-semibold border border-edge-strong'
                                : 'text-ink-body hover:bg-surface-hover border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-edge-strong shrink-0"
                                style={{ backgroundColor: theme.accentColor }}
                              />
                              <span className="truncate">{theme.name}</span>
                            </div>
                            {currentTheme.id === theme.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                    </div>

                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 text-sky-700 dark:text-sky-400 flex items-center gap-1.5 border-t border-edge pt-1.5">
                      <Moon className="w-3 h-3" />
                      <span>Dark Mode</span>
                    </div>
                    <div className="space-y-0.5">
                      {jekyllThemes
                        .filter((t) => !t.isLight)
                        .map((theme) => (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                              onSelectTheme(theme);
                              setShowThemePicker(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors flex items-center justify-between cursor-pointer ${
                              currentTheme.id === theme.id
                                ? 'bg-accent-soft text-accent-ink font-semibold border border-edge-strong'
                                : 'text-ink-body hover:bg-surface-hover border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-edge-strong shrink-0"
                                style={{ backgroundColor: theme.accentColor }}
                              />
                              <span className="truncate">{theme.name}</span>
                            </div>
                            {currentTheme.id === theme.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleExportCvPdf}
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-surface-deep hover:bg-surface-hover text-ink border border-edge-strong text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Export Official CV (PDF format)"
              >
                {downloaded ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                )}
                <span className="hidden md:inline">{downloaded ? 'Exported PDF' : 'Export CV'}</span>
                <span className="md:hidden">{downloaded ? 'PDF' : 'CV'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Single-line horizontally scrollable tabs bar (all 8 tabs preserved) */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-1 bg-surface-inset p-1 rounded-xl border border-edge overflow-x-auto no-scrollbar scroll-smooth"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? tab.activeClass || 'bg-emerald-600 text-white shadow-sm font-semibold'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-hover font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>
    </>
  );
};
