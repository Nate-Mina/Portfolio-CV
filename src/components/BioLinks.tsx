import React, { useState, useEffect, useMemo } from 'react';
import { handleImageError } from '../utils/imageUtils';
import {
  Globe,
  Github,
  Linkedin,
  Facebook,
  Instagram,
  Youtube,
  Music,
  Headphones,
  Video,
  MessageSquare,
  AtSign,
  Image as ImageIcon,
  Compass,
  Copy,
  Check,
  Search,
  ExternalLink,
  MapPin,
  Mail,
  Zap,
  Sparkles,
  QrCode,
  CheckCircle2,
  Maximize2,
  Camera,
  Flame,
  Activity,
  Cpu,
  Code2,
  LayoutGrid,
  List as ListIcon,
  Wrench,
  Server,
  Award,
} from 'lucide-react';
import { JekyllTheme, LinkItem, PortfolioTabId } from '../types';
import { profileData } from '../data/profileData';
import { fetchSiteVisits, incrementSiteVisits } from '../services/consultationStore';

interface BioLinksProps {
  currentTheme: JekyllTheme;
  onOpenQr: () => void;
  onOpenTerminal: () => void;
  onOpenGallery?: () => void;
  onOpenCustomQr?: (url: string, title: string) => void;
  onNavigateTab?: (tab: PortfolioTabId) => void;
}

export const BioLinks: React.FC<BioLinksProps> = ({
  currentTheme,
  onOpenQr,
  onOpenTerminal,
  onOpenGallery,
  onOpenCustomQr,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [visitorCount, setVisitorCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const syncVisits = async () => {
      const sessionKey = 'nate_site_visit_counted';
      let alreadyCounted = false;
      try {
        alreadyCounted =
          typeof window !== 'undefined' && sessionStorage.getItem(sessionKey) === '1';
      } catch {
        alreadyCounted = false;
      }

      const count = alreadyCounted
        ? await fetchSiteVisits()
        : await incrementSiteVisits();

      if (!cancelled && count !== null) {
        setVisitorCount(count);
        if (!alreadyCounted) {
          try {
            sessionStorage.setItem(sessionKey, '1');
          } catch {
            // Ignore storage errors
          }
        }
      }
    };

    syncVisits();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleQrClick = (url: string, title: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onOpenCustomQr) {
      onOpenCustomQr(url, title);
    } else {
      onOpenQr();
    }
  };

  const handleCopy = (url: string, id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLinkId(id);
    setTimeout(() => setCopiedLinkId(null), 2000);
  };

  const renderCardIcon = (link: LinkItem) => {
    if (link.iconText || link.iconName === 'Monogram') {
      return (
        <div className="w-10 h-10 rounded-xl bg-purple-600/15 border border-purple-500/35 flex items-center justify-center font-mono font-bold text-xs text-purple-700 dark:text-purple-300">
          {link.iconText || 'p_c'}
        </div>
      );
    }

    const colorClassMap: Record<string, string> = {
      linkedin: 'bg-sky-500/15 border-sky-600/35 text-sky-700 dark:text-sky-400',
      youtube: 'bg-red-500/15 border-red-600/35 text-red-700 dark:text-red-400',
      'music-portfolio': 'bg-purple-500/15 border-purple-600/35 text-purple-700 dark:text-purple-400',
      facebook: 'bg-blue-500/15 border-blue-600/35 text-blue-700 dark:text-blue-400',
      tiktok: 'bg-rose-500/15 border-rose-600/35 text-rose-700 dark:text-rose-400',
      instagram: 'bg-pink-500/15 border-pink-600/35 text-pink-700 dark:text-pink-400',
      reddit: 'bg-orange-500/15 border-orange-600/35 text-orange-700 dark:text-orange-400',
      threads: 'bg-surface-deep border-edge-strong text-ink',
      pinterest: 'bg-red-500/15 border-red-600/35 text-red-700 dark:text-red-400',
      github: 'bg-amber-500/15 border-amber-600/35 text-amber-800 dark:text-amber-400',
      website: 'bg-emerald-500/15 border-emerald-600/35 text-emerald-800 dark:text-emerald-400',
      'polymath-portal': 'bg-emerald-500/15 border-emerald-600/35 text-emerald-800 dark:text-emerald-400',
      'pull-house-heat-to-pool': 'bg-cyan-500/15 border-cyan-600/35 text-cyan-800 dark:text-cyan-400',
      'vitalstats-portal': 'bg-teal-500/15 border-teal-600/35 text-teal-800 dark:text-teal-400',
      'dominnately-health': 'bg-rose-500/15 border-rose-600/35 text-rose-700 dark:text-rose-400',
      'polymath-odds': 'bg-amber-500/15 border-amber-600/35 text-amber-800 dark:text-amber-300',
      'cert-gen-ai': 'bg-amber-500/15 border-amber-600/35 text-amber-800 dark:text-amber-300',
      'cert-seo-squarespace': 'bg-amber-500/15 border-amber-600/35 text-amber-800 dark:text-amber-300',
      'cert-5-whys-miro': 'bg-amber-500/15 border-amber-600/35 text-amber-800 dark:text-amber-300',
      'cert-canva-web': 'bg-amber-500/15 border-amber-600/35 text-amber-800 dark:text-amber-300',
    };

    const boxClass =
      colorClassMap[link.id] || 'bg-surface-deep border-edge-strong text-accent-ink';
    const iconProps = { className: 'w-5 h-5' };

    let iconEl = <Globe {...iconProps} />;
    switch (link.iconName) {
      case 'Linkedin':
        iconEl = <Linkedin {...iconProps} />;
        break;
      case 'Youtube':
        iconEl = <Youtube {...iconProps} />;
        break;
      case 'Music':
        iconEl = <Music {...iconProps} />;
        break;
      case 'Headphones':
        iconEl = <Headphones {...iconProps} />;
        break;
      case 'Facebook':
        iconEl = <Facebook {...iconProps} />;
        break;
      case 'Instagram':
        iconEl = <Instagram {...iconProps} />;
        break;
      case 'Video':
        iconEl = <Video {...iconProps} />;
        break;
      case 'MessageSquare':
        iconEl = <MessageSquare {...iconProps} />;
        break;
      case 'AtSign':
        iconEl = <AtSign {...iconProps} />;
        break;
      case 'Image':
        iconEl = <ImageIcon {...iconProps} />;
        break;
      case 'Github':
        iconEl = <Github {...iconProps} />;
        break;
      case 'Cpu':
        iconEl = <Cpu {...iconProps} />;
        break;
      case 'Flame':
        iconEl = <Flame {...iconProps} />;
        break;
      case 'Activity':
        iconEl = <Activity {...iconProps} />;
        break;
      case 'Compass':
        iconEl = <Compass {...iconProps} />;
        break;
      case 'Award':
        iconEl = <Award {...iconProps} />;
        break;
      default:
        iconEl = <Globe {...iconProps} />;
    }

    return (
      <div
        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${boxClass}`}
      >
        {iconEl}
      </div>
    );
  };

  const getCategoryTextStyle = (badgeVariant?: string) => {
    switch (badgeVariant) {
      case 'purple':
        return 'text-purple-700 dark:text-purple-300';
      case 'blue':
        return 'text-sky-700 dark:text-sky-300';
      case 'rose':
        return 'text-rose-700 dark:text-rose-300';
      case 'pink':
        return 'text-pink-700 dark:text-pink-300';
      case 'orange':
        return 'text-orange-700 dark:text-orange-300';
      case 'amber':
        return 'text-amber-800 dark:text-amber-300';
      case 'emerald':
        return 'text-emerald-800 dark:text-emerald-300';
      default:
        return 'text-ink-muted';
    }
  };

  const filteredLinks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return profileData.links.filter((link) => {
      const matchesCategory = selectedCategory === 'all' || link.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        link.title.toLowerCase().includes(query) ||
        link.subtitle.toLowerCase().includes(query) ||
        Boolean(link.handle && link.handle.toLowerCase().includes(query)) ||
        link.displayUrl.toLowerCase().includes(query)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Profile Header Card */}
      <div
        className={`relative overflow-hidden rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass}`}
      >
        <div className="h-40 sm:h-48 w-full relative overflow-hidden bg-surface">
          <img
            src={profileData.bannerUrl}
            alt="Hardware Banner"
            data-filename="jekyll_banner_header_1786134616127.jpg"
            className="w-full h-full object-cover opacity-85"
            referrerPolicy="no-referrer"
            onError={(e) => handleImageError(e, 'jekyll_banner_header_1786134616127.jpg')}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex gap-2">
            <button
              type="button"
              onClick={onOpenTerminal}
              className="px-2.5 py-1.5 rounded-xl bg-surface-inset hover:bg-surface text-emerald-800 dark:text-emerald-300 border border-slate-600/80 backdrop-blur-sm text-[11px] font-mono inline-flex items-center gap-1.5 transition-colors shadow-md cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">CLI Terminal</span>
            </button>
            <button
              type="button"
              onClick={onOpenQr}
              className="px-2.5 py-1.5 rounded-xl bg-surface-inset hover:bg-surface text-sky-800 dark:text-sky-300 border border-slate-600/80 backdrop-blur-sm text-[11px] font-mono inline-flex items-center gap-1.5 transition-colors shadow-md cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">QR Code</span>
            </button>
          </div>
        </div>

        <div className="px-5 sm:px-8 pb-7 pt-0 relative -mt-14 sm:-mt-18">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-5 text-center sm:text-left">
            <button
              type="button"
              onClick={onOpenGallery}
              className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-2xl sm:rounded-3xl p-1 bg-gradient-to-br from-emerald-500 via-sky-500 to-purple-600 shadow-xl shrink-0 cursor-pointer group hover:scale-105 transition-transform"
              title={`Click to view photo gallery (${profileData.galleryPhotos?.length || 8} photos)`}
            >
              <img
                src={profileData.avatarUrl}
                alt={profileData.name}
                data-filename="MAIN.jpg"
                className="w-full h-full object-cover rounded-[14px] sm:rounded-[20px]"
                referrerPolicy="no-referrer"
                onError={(e) => handleImageError(e, 'MAIN.jpg')}
              />
              <div className="absolute inset-0 rounded-[14px] sm:rounded-[20px] bg-slate-950/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity">
                <Maximize2 className="w-6 h-6 text-emerald-800 dark:text-emerald-300" />
                <span className="text-[10px] font-mono font-bold text-white mt-1">
                  View Photos
                </span>
              </div>
            </button>

            <div className="flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-mono font-bold text-ink tracking-tight">
                  {profileData.name}
                </h1>
                <span className="text-xs font-mono font-semibold text-accent-ink">
                  {profileData.handle}
                </span>
                {onOpenGallery && (
                  <button
                    type="button"
                    onClick={onOpenGallery}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-inset hover:bg-surface-hover text-purple-700 dark:text-purple-300 border border-edge-strong text-xs font-mono font-semibold transition-colors cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{profileData.galleryPhotos?.length || 8} Photos</span>
                  </button>
                )}
              </div>

              <p className="text-sm font-mono font-medium text-ink-body">{profileData.title}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-ink-muted font-sans pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-accent-ink" />
                  {profileData.location}
                </span>
                <span>&bull;</span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                  {profileData.emails[0]}
                </span>
              </div>
            </div>
          </div>

          <p className="mt-5 text-sm text-ink-body font-sans leading-relaxed border-t border-edge pt-4">
            {profileData.bioSummary}
          </p>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Liquid-Cooled Hardware
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-accent-ink" />
              Local AI &amp; Automation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
              First-Principles Systems Engineering
            </span>
          </div>

          {onNavigateTab && (
            <div className="mt-5 pt-4 border-t border-edge grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateTab('purecomp')}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-mono text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Cpu className="w-4 h-4 shrink-0" />
                <span className="truncate">Pure Computers</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('hire')}
                className="px-3.5 py-2.5 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge-strong text-ink font-mono text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4 text-accent-ink shrink-0" />
                <span className="truncate">Hire / $20 CV</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('portfolio')}
                className="px-3.5 py-2.5 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge-strong text-ink font-mono text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Code2 className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />
                <span className="truncate">Portfolio Works</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('music')}
                className="px-3.5 py-2.5 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge-strong text-ink font-mono text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Headphones className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
                <span className="truncate">DomInNATEly Music</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Social Profiles & Media Hub Section */}
      <section className="relative overflow-hidden rounded-3xl surface-card border p-5 sm:p-8 space-y-6">
        <div className="space-y-4">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Featured Directory &bull; Social Networks &amp; Media Endpoints</span>
          </div>

          <div className="pb-5 border-b border-edge space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-sans font-bold text-ink tracking-tight">
              Social Profiles, Content Channels &amp; Media Hub
            </h2>
            <p className="text-sm text-ink-body font-sans max-w-3xl leading-relaxed">
              Connect with Nathaniel Mina across official social media networks, video channels, business pages, and engineering projects.
            </p>
          </div>

          {/* Search & Category Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 font-mono text-xs">
              {[
                { id: 'all', label: 'All Channels' },
                { id: 'primary', label: 'Primary Platforms' },
                { id: 'social', label: 'Social & Video' },
                { id: 'community', label: 'Community & Boards' },
                { id: 'credentials', label: 'Certifications' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 cursor-pointer border ${
                    selectedCategory === cat.id
                      ? 'bg-purple-600 text-white border-purple-600 font-bold'
                      : 'bg-surface-inset hover:bg-surface-hover text-ink-muted hover:text-ink border-edge'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search profiles or handles..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>
          </div>
        </div>

        {/* View Switcher Bar */}
        <div className="flex items-center justify-between">
          <div className="text-xs font-mono text-ink-muted">
            Showing <strong className="text-ink tabular-nums">{filteredLinks.length}</strong> channels
          </div>
          <div className="flex items-center gap-1 bg-surface-inset border border-edge p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title="List View"
            >
              <ListIcon className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>
        </div>

        {/* Links Display */}
        {filteredLinks.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-surface-inset border border-edge text-ink-muted font-mono text-xs">
            No profiles matched &ldquo;{searchQuery}&rdquo;. Clear search to view all channels.
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredLinks.map((link) => {
              const isCopied = copiedLinkId === link.id;
              return (
                <div
                  key={link.id}
                  className="group flex flex-col justify-between p-4 sm:p-5 rounded-2xl bg-surface-inset hover:bg-surface-elevated border border-edge hover:border-purple-500/60 transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    {renderCardIcon(link)}
                    {link.badge && (
                      <span
                        className={`text-[10px] font-mono uppercase tracking-wider font-bold text-right ${getCategoryTextStyle(
                          link.badgeVariant
                        )}`}
                      >
                        {link.badge}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 mb-4 flex-1">
                    <h3 className="text-base font-bold text-ink group-hover:text-purple-700 dark:group-hover:text-purple-800 dark:group-hover:text-purple-300 transition-colors font-sans tracking-tight">
                      {link.title}
                    </h3>
                    <p className="text-[11px] font-mono text-ink-subtle truncate">
                      {link.handle || link.displayUrl}
                    </p>
                    <p className="text-xs text-ink-body font-sans leading-relaxed pt-1 line-clamp-3">
                      {link.subtitle}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-edge flex items-center justify-between mt-auto text-xs">
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono font-semibold text-purple-700 dark:text-purple-300 hover:underline"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleQrClick(link.url, link.title, e)}
                        className="p-1.5 rounded-lg bg-surface hover:bg-surface-hover text-sky-700 dark:text-sky-400 border border-edge transition-colors cursor-pointer"
                        title="Show QR Code"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleCopy(link.url, link.id, e)}
                        className="p-1.5 rounded-lg bg-surface hover:bg-surface-hover text-ink-muted hover:text-ink border border-edge transition-colors cursor-pointer"
                        title="Copy Link URL"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredLinks.map((link) => {
              const isCopied = copiedLinkId === link.id;
              return (
                <div
                  key={link.id}
                  className="group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-inset hover:bg-surface-elevated border border-edge hover:border-purple-500/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {renderCardIcon(link)}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-ink group-hover:text-purple-700 dark:group-hover:text-purple-800 dark:group-hover:text-purple-300 transition-colors font-sans truncate">
                          {link.title}
                        </h3>
                        {link.badge && (
                          <span
                            className={`text-[10px] font-mono uppercase tracking-wider font-bold ${getCategoryTextStyle(
                              link.badgeVariant
                            )}`}
                          >
                            {link.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-ink-muted truncate">
                        {link.handle || link.displayUrl} &bull;{' '}
                        <span className="text-ink-body font-sans">{link.subtitle}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-edge">
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-300 border border-purple-500/40 text-xs font-mono font-semibold transition-colors"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={(e) => handleQrClick(link.url, link.title, e)}
                      className="p-2 rounded-lg bg-surface hover:bg-surface-hover text-sky-700 dark:text-sky-400 border border-edge transition-colors cursor-pointer"
                      title="Show QR Code"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleCopy(link.url, link.id, e)}
                      className="p-2 rounded-lg bg-surface hover:bg-surface-hover text-ink-muted hover:text-ink border border-edge transition-colors cursor-pointer"
                      title="Copy Link URL"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* About Nathaniel Summary Card */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}
      >
        <div className="flex items-center justify-between flex-wrap gap-4 border-b border-edge pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-700 dark:text-purple-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-mono font-bold text-ink">
                About Nathaniel (Nate) Mina
              </h2>
              <p className="text-xs font-mono text-ink-muted">
                Mechanical Engineer &bull; Systems Architect &bull; Tech Entrepreneur
              </p>
            </div>
          </div>

          {visitorCount !== null && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-inset border border-edge text-xs font-mono text-accent-ink">
              <Activity className="w-4 h-4" />
              <span>
                Site Visits: <strong className="text-ink tabular-nums">{visitorCount.toLocaleString()}</strong>
              </span>
            </div>
          )}
        </div>

        <div className="space-y-4 text-ink-body font-sans text-sm sm:text-base leading-relaxed">
          <p>
            I&rsquo;m a mechanical engineer turned systems architect and tech entrepreneur who loves building things that actually work under pressure&mdash;whether that&rsquo;s custom multi-GPU workstations, rugged marine IT infrastructure, or thermodynamic heat-recovery systems that defy conventional utility bills.
          </p>
          <p>
            As the CEO of Pure Computers, I lead a team dedicated to delivering high-performance hardware, enterprise IT, and intelligent automation solutions. My background blends rigorous engineering principles (B.S. in Mechanical Engineering from RIT) with modern software development, automation, and AI integration.
          </p>
          <p>
            When I&rsquo;m not architecting infrastructure or scripting Python pipelines, you&rsquo;ll likely find me producing digital music and exploring creative media under the project title{' '}
            <a
              href="https://nate-mina.github.io/DomInNATEly/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-700 dark:text-purple-300 font-mono font-bold hover:underline inline-flex items-center gap-1"
            >
              DomInNATEly <ExternalLink className="w-3.5 h-3.5 inline" />
            </a>
            . I believe the best technical solutions live at the intersection of robust hardware, clean software architecture, and a relentless curiosity for how the universe ticks.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-ink-muted">
            Core Expertise &amp; Domains
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-surface-inset border border-edge space-y-2 hover:border-purple-500/50 transition-colors">
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 font-mono font-bold text-xs uppercase tracking-wider">
                <Server className="w-4 h-4" />
                <span>Systems Architecture</span>
              </div>
              <p className="text-xs text-ink-body leading-relaxed font-sans">
                Bespoke multi-GPU compute nodes, component-level diagnostics, and marine/server-grade networking.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-surface-inset border border-edge space-y-2 hover:border-emerald-500/50 transition-colors">
              <div className="flex items-center gap-2 text-accent-ink font-mono font-bold text-xs uppercase tracking-wider">
                <Code2 className="w-4 h-4" />
                <span>Software &amp; Automation</span>
              </div>
              <p className="text-xs text-ink-body leading-relaxed font-sans">
                Python, TypeScript, React, and enterprise workflow automation (Power Automate &amp; local LLM pipelines).
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-surface-inset border border-edge space-y-2 hover:border-sky-500/50 transition-colors">
              <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400 font-mono font-bold text-xs uppercase tracking-wider">
                <Wrench className="w-4 h-4" />
                <span>Engineering &amp; Thermal</span>
              </div>
              <p className="text-xs text-ink-body leading-relaxed font-sans">
                FEA workflows, SolidWorks, AutoCAD, and applied thermodynamic systems (like my house-to-pool heat recovery project).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
