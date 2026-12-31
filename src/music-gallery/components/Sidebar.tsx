import React from 'react';
import {
  Disc,
  Sparkles,
  Mic,
  Rss,
  Heart,
  Clock,
  RefreshCw,
  Sun,
  Moon,
  X,
  ExternalLink,
} from 'lucide-react';
import { ActivePage } from '../types';
import { YOUTUBE_CHANNEL_URL } from '../data/tracks';
import { ABOUT_ME_URL } from '../data/socials';

interface SidebarProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  counts: {
    youtube: number;
    suno: number;
    sunoUnedited: number;
    favorites: number;
    recent: number;
  };
  sunoPlaylistUrl: string;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isSyncingSuno: boolean;
  sunoSyncMessage: string | null;
  sunoSyncStatus: 'idle' | 'updated' | 'up-to-date' | 'error';
  onCheckSunoUpdates: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  embeddedInPortfolio?: boolean;
  hideThemeToggle?: boolean;
}

interface NavRow {
  id: ActivePage;
  label: string;
  count?: number;
  icon: React.FC<{ className?: string }>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  counts,
  sunoPlaylistUrl,
  isDarkMode,
  onToggleDarkMode,
  isSyncingSuno,
  sunoSyncMessage,
  sunoSyncStatus,
  onCheckSunoUpdates,
  isMobileOpen,
  onCloseMobile,
  embeddedInPortfolio = false,
  hideThemeToggle = false,
}) => {
  const browseItems: NavRow[] = [
    { id: 'youtube', label: 'YouTube Gallery', count: counts.youtube, icon: Disc },
    { id: 'suno', label: 'Suno Top Hits', count: counts.suno, icon: Sparkles },
    { id: 'suno-unedited', label: 'Unedited Vocals', count: counts.sunoUnedited, icon: Mic },
    { id: 'socials', label: 'Socials Feed', icon: Rss },
  ];

  const libraryItems: NavRow[] = [
    { id: 'favorites', label: 'Favorites', count: counts.favorites, icon: Heart },
    { id: 'recent', label: 'Recently Played', count: counts.recent, icon: Clock },
  ];

  const externalLinks = [
    { label: 'Portfolio', href: ABOUT_ME_URL },
    { label: 'YouTube', href: YOUTUBE_CHANNEL_URL },
    { label: 'TikTok', href: 'https://www.tiktok.com/@dominnately' },
    { label: 'Suno', href: sunoPlaylistUrl },
  ];

  const handleNavClick = (page: ActivePage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#09090b] text-neutral-900 dark:text-neutral-100 border-r border-neutral-200 dark:border-white/10">
      {/* Brand Wordmark */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-200 dark:border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('youtube')}
          className="text-xl tracking-tight leading-none whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-md"
        >
          <span className="font-bold">Dom</span>
          <span className="font-bold text-cyan-600 dark:text-cyan-400">InNATE</span>
          <span className="font-bold">ly</span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 -mr-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Primary navigation">
        {/* Browse */}
        <div>
          <p className="px-3 mb-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            Browse
          </p>
          <div className="space-y-0.5">
            {browseItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  id={`sidebar-nav-${item.id}`}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 dark:bg-cyan-400/15 font-semibold'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Library */}
        <div>
          <p className="px-3 mb-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            Your Library
          </p>
          <div className="space-y-0.5">
            {libraryItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  id={`sidebar-nav-${item.id}`}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 dark:bg-cyan-400/15 font-semibold'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Suno Sync */}
        <div className="px-1 pt-2 border-t border-neutral-200 dark:border-white/10">
          <button
            id="sidebar-check-suno-btn"
            type="button"
            onClick={onCheckSunoUpdates}
            disabled={isSyncingSuno}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 hover:bg-neutral-100 dark:hover:bg-white/10 text-xs font-semibold text-neutral-800 dark:text-neutral-100 transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${isSyncingSuno ? 'animate-spin' : ''}`} />
            <span>{isSyncingSuno ? 'Checking Suno...' : 'Check Suno Updates'}</span>
          </button>
          {sunoSyncMessage && (
            <p
              className={`mt-2 px-2 text-xs leading-snug ${
                sunoSyncStatus === 'updated'
                  ? 'text-cyan-700 dark:text-cyan-300 font-medium'
                  : sunoSyncStatus === 'error'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
              role="status"
            >
              {sunoSyncMessage}
            </p>
          )}
        </div>

        {/* Quiet External Links */}
        <div className="pt-2 border-t border-neutral-200 dark:border-white/10 px-3">
          <p className="mb-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            Channels
          </p>
          <div className="flex flex-col gap-1.5">
            {externalLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between text-sm text-neutral-600 dark:text-neutral-400 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors py-1"
              >
                <span>{link.label}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-50" />
              </a>
            ))}
          </div>
        </div>
      </nav>

      {/* Footer Theme Switch */}
      {!hideThemeToggle ? (
        <div className="px-3 py-3 border-t border-neutral-200 dark:border-white/10 shrink-0 pb-28 lg:pb-24">
          <button
            id="dark-mode-toggle"
            type="button"
            onClick={onToggleDarkMode}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
            aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            <span className="flex items-center gap-2.5">
              {isDarkMode ? (
                <Moon className="w-4 h-4 text-cyan-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <span>{isDarkMode ? 'Dark theme' : 'Light theme'}</span>
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {isDarkMode ? 'On' : 'Off'}
            </span>
          </button>
        </div>
      ) : (
        <div className="shrink-0 pb-24" />
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside
        className="hidden lg:block fixed left-0 bottom-0 w-60 z-30"
        style={{ top: embeddedInPortfolio ? 'var(--portfolio-header-height, 65px)' : 0 }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
