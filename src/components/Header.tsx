import React, { useState, useRef, useEffect } from 'react';
import { Terminal, QrCode, Download, Sparkles, Check, Briefcase, ArrowRight, ChevronDown, Sun, Moon } from 'lucide-react';
import { JekyllTheme, PortfolioTabId } from '../types';
import { jekyllThemes, profileData } from '../data/profileData';
import { handleImageError } from '../utils/imageUtils';
import { exportCvPdf } from '../utils/exportPdfCv';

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
    const timer = setTimeout(() => setIsGlowing(false), 800);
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
      resizeObserver = new ResizeObserver(() => {
        updateHeaderHeight();
      });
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
      {/* Top Custom Portfolio Promo Banner (not frozen; scrolls with page) */}
      <div className="w-full shrink-0 bg-gradient-to-r from-emerald-950/90 via-slate-900 to-sky-950/90 border-b border-emerald-500/25 promo-banner-preserve">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-1.5 flex items-center justify-center">
          <button
            type="button"
            onClick={() => (onOpenHire ? onOpenHire('portfolio_build') : setActiveTab('hire'))}
            className="text-[11px] sm:text-xs font-mono text-emerald-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer text-center group"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              Like this portfolio?{' '}
              <span className="underline decoration-emerald-400/70 underline-offset-2 font-bold text-white group-hover:text-emerald-300">
                Get your Custom Interactive CV to show employer&apos;s, TXT/Call Nathaniel now at (585)484-1764 for free estimate and get yours for as low as $20
              </span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </div>
      </div>

      <header
        id="portfolio-main-header"
        ref={headerRef}
        className="w-full shrink-0 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md sticky top-0 z-40"
      >
        {/* Primary Navigation & Brand Header Bar */}
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            onClick={onOpenGallery}
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-gradient-to-tr from-emerald-500 to-sky-500 p-0.5 shadow-lg shadow-emerald-950/40 cursor-pointer group hover:scale-105 transition-all relative shrink-0"
            title={`Click to view photo gallery (${profileData.galleryPhotos?.length || 0} photos)`}
          >
            <img
              src={profileData.avatarUrl}
              alt={profileData.name}
              data-filename="MAIN.jpg"
              className="w-full h-full object-cover rounded-[7px] sm:rounded-[10px]"
              referrerPolicy="no-referrer"
              onError={(e) => handleImageError(e, 'MAIN.jpg')}
            />
            <div className="absolute inset-0 rounded-[7px] sm:rounded-[10px] bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-mono font-bold text-slate-100 tracking-tight truncate">
                {profileData.name}
              </h1>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 font-mono truncate max-w-[200px] sm:max-w-none">
              {profileData.title}
            </p>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 overflow-x-auto no-scrollbar scroll-smooth max-w-full flex-nowrap sm:flex-wrap">
          <button
            onClick={() => setActiveTab('links')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'links'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            Link In Bio
          </button>
          <button
            onClick={() => setActiveTab('resume')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'resume'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            CV &amp; Resume
          </button>
          <button
            onClick={() => setActiveTab('purecomp')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'purecomp'
                ? 'bg-emerald-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            Pure Computers
          </button>
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'portfolio'
                ? 'bg-emerald-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            Portfolio / Works
          </button>
          <button
            onClick={() => setActiveTab('music')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'music'
                ? 'bg-red-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            Music &amp; Podcasts
          </button>
          <button
            onClick={() => setActiveTab('cases')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'cases'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            Case Studies
          </button>
          <button
            onClick={() => setActiveTab('about')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'about'
                ? 'bg-purple-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            About Me
          </button>
          <button
            onClick={() => setActiveTab('hire')}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'hire'
                ? 'bg-emerald-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            Contact Me
          </button>
        </div>

        {/* Right Tools & Actions Toolbar */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Hire Me Button (placed directly before CLI Terminal) */}
          <button
            type="button"
            onClick={() => (onOpenHire ? onOpenHire('contract') : setActiveTab('hire'))}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-mono font-bold transition-all shadow-sm cursor-pointer ${
              activeTab === 'hire'
                ? 'bg-emerald-500 text-slate-950 border border-emerald-400 shadow-emerald-500/30'
                : 'bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white border border-emerald-400/40'
            }`}
            title="Hire Nathaniel Mina or Request a Custom Portfolio"
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span>Hire Me</span>
          </button>

          {/* CLI Terminal Button */}
          <button
            onClick={onOpenTerminal}
            className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 hover:border-emerald-500/40 text-xs font-mono font-medium transition-all shadow-sm"
            title="Open Terminal"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">CLI Terminal</span>
          </button>

          {/* QR Share Button */}
          <button
            onClick={onOpenQr}
            className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-400 border border-slate-800 hover:border-sky-500/40 text-xs font-mono font-medium transition-all shadow-sm"
            title="Share via QR Code"
          >
            <QrCode className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">QR Share</span>
          </button>

          {/* Themes Dropdown */}
          <div className="relative" ref={themePickerRef}>
            <button
              type="button"
              onClick={() => setShowThemePicker((prev) => !prev)}
              aria-expanded={showThemePicker}
              aria-haspopup="listbox"
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl border text-xs font-mono font-medium transition-all duration-300 cursor-pointer ${
                currentTheme.isLight
                  ? 'bg-[#e0e7f1] hover:bg-[#cbd5e1] text-slate-900 border-[#64748b]'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
              } ${
                isGlowing
                  ? 'ring-2 ring-emerald-400 border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.5)] scale-105'
                  : ''
              }`}
              title={`Current theme: ${currentTheme.name} — Click to switch light or dark themes`}
            >
              {currentTheme.isLight ? (
                <Sun className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
              <span>Themes</span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-75 transition-transform duration-200 ${
                  showThemePicker ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showThemePicker && (
              <div
                role="listbox"
                aria-label="Theme Selections"
                className={`absolute right-0 mt-2 w-64 rounded-xl border p-2.5 shadow-2xl z-50 ${
                  currentTheme.isLight
                    ? 'border-[#64748b] bg-[#eef2f7] text-slate-900'
                    : 'border-slate-700 bg-slate-900 text-slate-100'
                }`}
              >
                <div className="flex items-center justify-between px-2 py-1 border-b border-slate-800/30 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider font-mono text-slate-400">
                    Themes
                  </span>
                  <span className="text-[10px] font-mono text-emerald-500 font-semibold truncate max-w-[130px]">
                    {currentTheme.name}
                  </span>
                </div>

                {/* Light Mode Section */}
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 text-amber-500 flex items-center gap-1.5">
                  <Sun className="w-3 h-3" />
                  <span>Light Mode</span>
                </div>
                <div className="space-y-1 mb-2">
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
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center justify-between cursor-pointer ${
                          currentTheme.id === theme.id
                            ? currentTheme.isLight
                              ? 'bg-emerald-600/15 text-emerald-800 font-semibold border border-emerald-700/40'
                              : 'bg-slate-800 text-emerald-400 font-semibold border border-emerald-500/30'
                            : currentTheme.isLight
                            ? 'text-slate-800 hover:bg-slate-300/60'
                            : 'text-slate-300 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full border border-slate-600/50 shrink-0"
                            style={{ backgroundColor: theme.accentColor }}
                          />
                          <span className="truncate">{theme.name}</span>
                        </div>
                        {currentTheme.id === theme.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    ))}
                </div>

                {/* Dark Mode Section */}
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 text-sky-400 flex items-center gap-1.5 border-t border-slate-800/30 pt-2">
                  <Moon className="w-3 h-3" />
                  <span>Dark Mode</span>
                </div>
                <div className="space-y-1">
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
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center justify-between cursor-pointer ${
                          currentTheme.id === theme.id
                            ? currentTheme.isLight
                              ? 'bg-emerald-600/15 text-emerald-800 font-semibold border border-emerald-700/40'
                              : 'bg-slate-800 text-emerald-400 font-semibold border border-emerald-500/30'
                            : currentTheme.isLight
                            ? 'text-slate-800 hover:bg-slate-300/60'
                            : 'text-slate-300 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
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

          {/* Export CV */}
          <button
            onClick={handleExportCvPdf}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono font-medium transition-colors shrink-0"
            title="Export Official CV (PDF format)"
          >
            {downloaded ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Download className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span className="hidden sm:inline">{downloaded ? 'Exported PDF' : 'Export CV (PDF)'}</span>
            <span className="sm:hidden">{downloaded ? 'PDF' : 'CV (PDF)'}</span>
          </button>
        </div>
      </div>
      </header>
    </>
  );
};
