import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { TRACKS, YOUTUBE_PLAYLIST_INFO } from './data/tracks';
import {
  Track,
  SunoTrack,
  ActivePage,
  SortField,
  CategoryFilter,
  TrackSource,
  sunoToTrack,
  getTrackSource,
  makeTrackKey,
} from './types';
import { Sidebar } from './components/Sidebar';
import { TrackCard } from './components/TrackCard';
import { SortingAndFilter } from './components/SortingAndFilter';
import { AudioPlayer } from './components/AudioPlayer';
import { ShareModal } from './components/ShareModal';
import { TrackDetailModal } from './components/TrackDetailModal';
import { LyricsModal } from './components/LyricsModal';
import { LyricsViewer } from './components/LyricsViewer';
import { getTrackLyrics } from './data/lyrics';
import { SunoPage } from './components/SunoPage';
import { SocialsFeedPage } from './components/SocialsFeedPage';
import { ShowcaseVideoPlayer } from './components/ShowcaseVideoPlayer';
import { SocialFooter } from './components/SocialFooter';
import { FrequencyVisualizer } from './components/FrequencyVisualizer';
import { FullscreenFocusView } from './components/FullscreenFocusView';
import { GlobalSearchResults, SearchResultGroup } from './components/GlobalSearchResults';
import { LibraryCollectionView } from './components/LibraryCollectionView';
import { useMusicLibrary } from './hooks/useMusicLibrary';
import {
  loadCachedSunoCatalog,
  checkSunoForNewSongs,
  SunoSyncedCatalog,
} from './services/sunoSync';
import {
  parseCurrentDeepLink,
  updateBrowserUrlForTrack,
} from './utils/deepLink';
import {
  Play,
  Pause,
  Shuffle,
  LayoutGrid,
  List,
  Music,
  Disc,
  Heart,
  Share2,
  ExternalLink,
  Tv,
  FileText,
  Search,
  X,
  Menu,
  Maximize2,
} from 'lucide-react';

export interface MusicGalleryControlCommand {
  action: 'toggle' | 'next' | 'prev' | 'stop';
  nonce: number;
}

export interface MusicGalleryPlaybackSnapshot {
  currentTrack: Track | null;
  isPlaying: boolean;
  hasInteracted: boolean;
  playbackTime: number;
  playbackDuration: number;
}

interface MusicGalleryAppProps {
  externalIsDarkMode?: boolean;
  isActiveTab?: boolean;
  externalControl?: MusicGalleryControlCommand | null;
  onPlaybackStateChange?: (snapshot: MusicGalleryPlaybackSnapshot) => void;
}

export default function App({
  externalIsDarkMode,
  isActiveTab = true,
  externalControl,
  onPlaybackStateChange,
}: MusicGalleryAppProps = {}) {
  // Dark Mode state with safe localStorage persistence (parent theme wins when embedded)
  const [internalDarkMode, setInternalDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage?.getItem('dominnately_theme');
        if (saved) return saved === 'dark';
      } catch {
        return true;
      }
    }
    return true;
  });
  const isEmbedded = externalIsDarkMode !== undefined;
  const isDarkMode = isEmbedded ? externalIsDarkMode : internalDarkMode;
  const setIsDarkMode = setInternalDarkMode;
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  // Navigation & Layout State
  const [activePage, setActivePage] = useState<ActivePage>('youtube');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const globalSearchInputRef = useRef<HTMLInputElement | null>(null);

  // Live Suno Catalog State (bundled data + localStorage cached updates)
  const [sunoCatalog, setSunoCatalog] = useState<SunoSyncedCatalog>(() =>
    loadCachedSunoCatalog()
  );
  const [isSyncingSuno, setIsSyncingSuno] = useState(false);
  const [sunoSyncMessage, setSunoSyncMessage] = useState<string | null>(null);
  const [sunoSyncStatus, setSunoSyncStatus] = useState<
    'idle' | 'updated' | 'up-to-date' | 'error'
  >('idle');

  // Local Library State (Favorites, Recently Played, Last Session Resume)
  const {
    favoriteKeys,
    recentEntries,
    lastSession,
    isFavorite,
    toggleFavorite,
    recordPlayed,
    updateSessionPosition,
    clearRecent,
    clearFavorites,
  } = useMusicLibrary();

  // Screen width state for desktop XL stage vs mobile audio player
  const [isDesktopXL, setIsDesktopXL] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1280;
    }
    return false;
  });

  useEffect(() => {
    const handleResize = () => setIsDesktopXL(window.innerWidth >= 1280);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Playback State
  const [currentTrack, setCurrentTrack] = useState<Track | null>(TRACKS[0] || null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isFocusOpen, setIsFocusOpen] = useState<boolean>(false);

  // Desktop Stage View Mode ('video' | 'lyrics' | 'artwork')
  const [stageMode, setStageMode] = useState<'video' | 'lyrics' | 'artwork'>('video');

  // Desktop Right-hand Player Size State ('sm' | 'md' | 'lg')
  const [stagePlayerSize, setStagePlayerSize] = useState<'sm' | 'md' | 'lg'>(() => {
    try {
      const saved = localStorage.getItem('dominately_stage_size');
      if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
    } catch {
      // ignore
    }
    return 'sm';
  });

  const handleStageSizeChange = (newSize: 'sm' | 'md' | 'lg') => {
    setStagePlayerSize(newSize);
    try {
      localStorage.setItem('dominately_stage_size', newSize);
    } catch {
      // ignore
    }
  };

  // Current Suno Track
  const [currentSunoTrack, setCurrentSunoTrack] = useState<SunoTrack | null>(
    () => sunoCatalog.hitsTracks[0] || null
  );

  // YouTube Sorting & Filtering State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('playlist');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Modals
  const [sharingTrack, setSharingTrack] = useState<Track | null>(null);
  const [detailedTrack, setDetailedTrack] = useState<Track | null>(null);
  const [lyricsTrack, setLyricsTrack] = useState<Track | null>(null);

  // Shared Playback Progress & Scrubber State
  const [playbackTime, setPlaybackTime] = useState<number>(0);
  const [playbackDuration, setPlaybackDuration] = useState<number>(0);
  const [seekTarget, setSeekTarget] = useState<number | null>(null);
  const [masterVolume, setMasterVolume] = useState<number>(80);
  const [isMasterMuted, setIsMasterMuted] = useState<boolean>(false);
  const lastSavedPosRef = useRef<{ key: string; time: number }>({ key: '', time: 0 });
  const didInitializeRef = useRef(false);

  // Persist dark mode class only in standalone mode
  useEffect(() => {
    if (isEmbedded) return;
    try {
      window.localStorage?.setItem('dominnately_theme', internalDarkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
    if (internalDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [internalDarkMode, isEmbedded]);

  // Global keyboard shortcuts: '/' focuses global search, 'Escape' clears search when focused
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isActiveTab || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isEditing && !isFocusOpen) {
        e.preventDefault();
        globalSearchInputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === globalSearchInputRef.current) {
        setGlobalSearchQuery('');
        globalSearchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActiveTab, isFocusOpen]);

  // Standardized Suno Track Lists
  const sunoTracksAsStandard = useMemo(
    () => sunoCatalog.hitsTracks.map((st) => sunoToTrack(st, 'suno')),
    [sunoCatalog.hitsTracks]
  );
  const sunoUneditedTracksAsStandard = useMemo(
    () => sunoCatalog.uneditedTracks.map((st) => sunoToTrack(st, 'suno-unedited')),
    [sunoCatalog.uneditedTracks]
  );

  // Unified lookup map across all three playlists using composite key `${source}:${id}`
  const trackMapByKey = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of TRACKS) {
      map.set(makeTrackKey(t.id, 'youtube'), t);
    }
    for (const t of sunoTracksAsStandard) {
      map.set(makeTrackKey(t.id, 'suno'), t);
    }
    for (const t of sunoUneditedTracksAsStandard) {
      map.set(makeTrackKey(t.id, 'suno-unedited'), t);
    }
    return map;
  }, [sunoTracksAsStandard, sunoUneditedTracksAsStandard]);

  const findTrackByIdAndSource = useCallback(
    (id: string, source: TrackSource | null): Track | null => {
      if (source) {
        return trackMapByKey.get(makeTrackKey(id, source)) || null;
      }
      return (
        trackMapByKey.get(makeTrackKey(id, 'youtube')) ||
        trackMapByKey.get(makeTrackKey(id, 'suno')) ||
        trackMapByKey.get(makeTrackKey(id, 'suno-unedited')) ||
        null
      );
    },
    [trackMapByKey]
  );

  // Initial deep link OR resume last played session on page reload (never forces autoplay)
  useEffect(() => {
    if (didInitializeRef.current) return;
    didInitializeRef.current = true;

    const deepLink = parseCurrentDeepLink();
    if (deepLink.trackId) {
      const matched = findTrackByIdAndSource(deepLink.trackId, deepLink.source);
      if (matched) {
        const src = getTrackSource(matched);
        setActivePage(src);
        setCurrentTrack(matched);
        setIsPlaying(false);
        if (matched.isSuno) {
          const pool =
            src === 'suno-unedited' ? sunoCatalog.uneditedTracks : sunoCatalog.hitsTracks;
          const st = pool.find((item) => item.id === matched.id);
          if (st) setCurrentSunoTrack(st);
        }
        if (deepLink.startSeconds && deepLink.startSeconds > 0) {
          setPlaybackTime(deepLink.startSeconds);
          setSeekTarget(deepLink.startSeconds);
        }
        setPlaybackDuration(matched.durationSeconds || 0);
        return;
      }
    }

    if (deepLink.tab) {
      setActivePage(deepLink.tab);
    }

    if (lastSession?.id) {
      const resumed = findTrackByIdAndSource(lastSession.id, lastSession.source);
      if (resumed) {
        setCurrentTrack(resumed);
        setIsPlaying(false);
        if (resumed.isSuno) {
          const pool =
            lastSession.source === 'suno-unedited'
              ? sunoCatalog.uneditedTracks
              : sunoCatalog.hitsTracks;
          const st = pool.find((item) => item.id === resumed.id);
          if (st) setCurrentSunoTrack(st);
        }
        if (lastSession.positionSeconds > 0) {
          setPlaybackTime(lastSession.positionSeconds);
          setSeekTarget(lastSession.positionSeconds);
          lastSavedPosRef.current = {
            key: makeTrackKey(resumed.id, lastSession.source),
            time: lastSession.positionSeconds,
          };
        }
        setPlaybackDuration(resumed.durationSeconds || 0);
      }
    }
  }, [findTrackByIdAndSource, lastSession, sunoCatalog.hitsTracks, sunoCatalog.uneditedTracks]);

  // Favorites & Recently Played resolved Track lists
  const favoriteTracks = useMemo(() => {
    return favoriteKeys
      .map((key) => trackMapByKey.get(key))
      .filter((t): t is Track => Boolean(t));
  }, [favoriteKeys, trackMapByKey]);

  const recentTracks = useMemo(() => {
    return recentEntries
      .map((entry) => trackMapByKey.get(entry.key))
      .filter((t): t is Track => Boolean(t));
  }, [recentEntries, trackMapByKey]);

  // Global search grouped across YouTube and both Suno playlists
  const globalSearchGroups = useMemo<SearchResultGroup[]>(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return [];

    const matchesTrack = (t: Track) =>
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      (t.featuredLyrics && t.featuredLyrics.toLowerCase().includes(q)) ||
      (t.description && t.description.toLowerCase().includes(q)) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q));

    return [
      { source: 'youtube', label: 'YouTube Gallery', tracks: TRACKS.filter(matchesTrack) },
      {
        source: 'suno',
        label: 'Suno Top Hits',
        tracks: sunoTracksAsStandard.filter(matchesTrack),
      },
      {
        source: 'suno-unedited',
        label: 'Unedited Vocals',
        tracks: sunoUneditedTracksAsStandard.filter(matchesTrack),
      },
    ];
  }, [globalSearchQuery, sunoTracksAsStandard, sunoUneditedTracksAsStandard]);

  // Active Suno Track synced with currentTrack
  const activeSunoTrack = useMemo(() => {
    const activePool =
      activePage === 'suno-unedited' ? sunoCatalog.uneditedTracks : sunoCatalog.hitsTracks;
    if (currentTrack?.isSuno) {
      const matchInCurrentPool = activePool.find((st) => st.id === currentTrack.id);
      if (matchInCurrentPool) return matchInCurrentPool;
      const matchInHits = sunoCatalog.hitsTracks.find((st) => st.id === currentTrack.id);
      if (matchInHits) return matchInHits;
      const matchInUnedited = sunoCatalog.uneditedTracks.find((st) => st.id === currentTrack.id);
      if (matchInUnedited) return matchInUnedited;
    }
    return currentSunoTrack;
  }, [currentTrack, currentSunoTrack, activePage, sunoCatalog]);

  // Throttled playback position persistence
  const handleTimeUpdate = useCallback(
    (time: number, dur: number) => {
      setPlaybackTime(time);
      if (dur > 0) setPlaybackDuration(dur);

      if (currentTrack && Number.isFinite(time) && time >= 0) {
        const src = getTrackSource(currentTrack);
        const key = makeTrackKey(currentTrack.id, src);
        if (
          lastSavedPosRef.current.key !== key ||
          Math.abs(time - lastSavedPosRef.current.time) >= 5
        ) {
          lastSavedPosRef.current = { key, time };
          updateSessionPosition(currentTrack.id, src, time);
        }
      }
    },
    [currentTrack, updateSessionPosition]
  );

  const handleSeekTo = useCallback(
    (time: number) => {
      setPlaybackTime(time);
      setSeekTarget(time);
      if (currentTrack) {
        const src = getTrackSource(currentTrack);
        lastSavedPosRef.current = { key: makeTrackKey(currentTrack.id, src), time };
        updateSessionPosition(currentTrack.id, src, time);
      }
    },
    [currentTrack, updateSessionPosition]
  );

  const handleVolumeChange = useCallback((vol: number, muted: boolean) => {
    setMasterVolume(vol);
    setIsMasterMuted(muted);
  }, []);

  // Select and play a track (records history + updates shareable URL)
  const activateTrack = useCallback(
    (track: Track) => {
      const src = getTrackSource(track);
      setHasInteracted(true);
      setCurrentTrack(track);
      setIsPlaying(true);
      setPlaybackTime(0);
      setPlaybackDuration(track.durationSeconds || 0);
      lastSavedPosRef.current = { key: makeTrackKey(track.id, src), time: 0 };
      recordPlayed(track.id, src);
      updateBrowserUrlForTrack(track.id, src);

      if (track.isSuno) {
        const pool =
          src === 'suno-unedited' ? sunoCatalog.uneditedTracks : sunoCatalog.hitsTracks;
        const st = pool.find((item) => item.id === track.id);
        if (st) setCurrentSunoTrack(st);
      }
    },
    [recordPlayed, sunoCatalog.hitsTracks, sunoCatalog.uneditedTracks]
  );

  const handlePlayTrack = useCallback(
    (track: Track) => {
      setHasInteracted(true);
      const isSameTrack =
        currentTrack?.id === track.id && getTrackSource(currentTrack) === getTrackSource(track);
      if (isSameTrack) {
        setIsPlaying((prev) => !prev);
      } else {
        activateTrack(track);
      }
    },
    [currentTrack, activateTrack]
  );

  const handlePlaySunoTrack = useCallback(
    (
      sunoTrack: SunoTrack,
      playlistKey: 'suno' | 'suno-unedited' =
        activePage === 'suno-unedited' ? 'suno-unedited' : 'suno'
    ) => {
      setHasInteracted(true);
      setCurrentSunoTrack(sunoTrack);
      const converted = sunoToTrack(sunoTrack, playlistKey);
      const isSameTrack =
        currentTrack?.id === converted.id && currentTrack?.sunoPlaylistKey === playlistKey;
      if (isSameTrack) {
        setIsPlaying((prev) => !prev);
      } else {
        activateTrack(converted);
      }
    },
    [activePage, currentTrack, activateTrack]
  );

  // Live check for newly added Suno songs
  const handleCheckSunoUpdates = useCallback(async () => {
    if (isSyncingSuno) return;
    setIsSyncingSuno(true);
    setSunoSyncMessage(null);
    setSunoSyncStatus('idle');
    const result = await checkSunoForNewSongs(sunoCatalog);
    setSunoCatalog(result.catalog);
    setSunoSyncStatus(result.status);
    setSunoSyncMessage(result.message);
    setIsSyncingSuno(false);
  }, [isSyncingSuno, sunoCatalog]);

  // Filtered & Sorted YouTube Tracks
  const filteredAndSortedTracks = useMemo(() => {
    let result = [...TRACKS];

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          (t.featuredLyrics && t.featuredLyrics.toLowerCase().includes(q)) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          (t.description && t.description.toLowerCase().includes(q))
      );
    }

    if (selectedCategory !== 'all') {
      result = result.filter((t) => t.category === selectedCategory);
    }

    result.sort((a, b) => {
      switch (sortField) {
        case 'playlist':
          return a.index - b.index;
        case 'newest':
          return b.index - a.index;
        case 'duration-desc':
          return b.durationSeconds - a.durationSeconds;
        case 'duration-asc':
          return a.durationSeconds - b.durationSeconds;
        case 'title-asc':
          return a.title.localeCompare(b.title);
        case 'title-desc':
          return b.title.localeCompare(a.title);
        default:
          return a.index - b.index;
      }
    });

    return result;
  }, [searchQuery, selectedCategory, sortField]);

  // Playlist passed to sticky AudioPlayer & Focus View Prev/Next
  const activePlaylistForAudioPlayer = useMemo(() => {
    if (activePage === 'favorites' && favoriteTracks.length > 0) {
      return favoriteTracks;
    }
    if (activePage === 'recent' && recentTracks.length > 0) {
      return recentTracks;
    }
    if (currentTrack?.isSuno) {
      if (currentTrack.sunoPlaylistKey === 'suno-unedited') {
        return sunoUneditedTracksAsStandard;
      }
      return sunoTracksAsStandard;
    }
    if (activePage === 'suno-unedited') {
      return sunoUneditedTracksAsStandard;
    }
    if (activePage === 'suno') {
      return sunoTracksAsStandard;
    }
    return filteredAndSortedTracks.length > 0 ? filteredAndSortedTracks : TRACKS;
  }, [
    activePage,
    favoriteTracks,
    recentTracks,
    currentTrack?.isSuno,
    currentTrack?.sunoPlaylistKey,
    sunoTracksAsStandard,
    sunoUneditedTracksAsStandard,
    filteredAndSortedTracks,
  ]);

  const handleNextInActivePlaylist = useCallback(() => {
    const list = activePlaylistForAudioPlayer;
    if (!currentTrack || list.length === 0) return;
    const idx = list.findIndex(
      (t) => t.id === currentTrack.id && getTrackSource(t) === getTrackSource(currentTrack)
    );
    const nextIdx = idx === -1 || idx >= list.length - 1 ? 0 : idx + 1;
    activateTrack(list[nextIdx]);
  }, [activePlaylistForAudioPlayer, currentTrack, activateTrack]);

  const handlePrevInActivePlaylist = useCallback(() => {
    const list = activePlaylistForAudioPlayer;
    if (!currentTrack || list.length === 0) return;
    const idx = list.findIndex(
      (t) => t.id === currentTrack.id && getTrackSource(t) === getTrackSource(currentTrack)
    );
    const prevIdx = idx <= 0 ? list.length - 1 : idx - 1;
    activateTrack(list[prevIdx]);
  }, [activePlaylistForAudioPlayer, currentTrack, activateTrack]);

  // Emit playback state to parent persistent mini-player
  useEffect(() => {
    onPlaybackStateChange?.({
      currentTrack,
      isPlaying,
      hasInteracted,
      playbackTime,
      playbackDuration,
    });
  }, [currentTrack, isPlaying, hasInteracted, playbackTime, playbackDuration, onPlaybackStateChange]);

  // Execute external mini-player controls from host portfolio
  useEffect(() => {
    if (!externalControl) return;
    if (externalControl.action === 'toggle') {
      setHasInteracted(true);
      setIsPlaying((prev) => !prev);
    } else if (externalControl.action === 'stop') {
      setIsPlaying(false);
      setHasInteracted(false);
    } else if (externalControl.action === 'next') {
      handleNextInActivePlaylist();
    } else if (externalControl.action === 'prev') {
      handlePrevInActivePlaylist();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalControl?.nonce]);

  // Quick Play All / Shuffle All (YouTube)
  const handlePlayAll = () => {
    if (filteredAndSortedTracks.length > 0) {
      activateTrack(filteredAndSortedTracks[0]);
    }
  };

  const handleShufflePlayAll = () => {
    if (filteredAndSortedTracks.length > 0) {
      const randomIndex = Math.floor(Math.random() * filteredAndSortedTracks.length);
      activateTrack(filteredAndSortedTracks[randomIndex]);
    }
  };

  const currentPageTitle = useMemo(() => {
    if (globalSearchQuery.trim() !== '') return 'Search';
    switch (activePage) {
      case 'youtube':
        return 'YouTube Gallery';
      case 'suno':
        return 'Suno Top Hits';
      case 'suno-unedited':
        return 'Unedited Vocals';
      case 'socials':
        return 'Socials Feed';
      case 'favorites':
        return 'Favorites';
      case 'recent':
        return 'Recently Played';
      default:
        return 'DomInNATEly';
    }
  }, [activePage, globalSearchQuery]);

  const handleSelectPage = (page: ActivePage) => {
    setActivePage(page);
    setGlobalSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showcaseTrack =
    currentTrack ||
    (activePage === 'suno-unedited'
      ? sunoUneditedTracksAsStandard[0]
      : activePage === 'suno'
      ? sunoTracksAsStandard[0]
      : TRACKS[0]);

  const activeSunoPlaylistUrl =
    activePage === 'suno-unedited'
      ? sunoCatalog.uneditedInfo.url
      : sunoCatalog.hitsInfo.url;

  const isCurrentFavorite = currentTrack
    ? isFavorite(currentTrack.id, getTrackSource(currentTrack))
    : false;

  return (
    <div
      className={`min-h-screen font-outfit transition-colors duration-200 ${
        isDarkMode ? 'bg-[#050507] text-white' : 'bg-neutral-50 text-neutral-900'
      }`}
    >
      {/* Sleek Fixed Left Sidebar (Desktop) & Drawer (Mobile) */}
      <Sidebar
        activePage={activePage}
        onSelectPage={handleSelectPage}
        counts={{
          youtube: TRACKS.length,
          suno: sunoCatalog.hitsTracks.length,
          sunoUnedited: sunoCatalog.uneditedTracks.length,
          favorites: favoriteTracks.length,
          recent: recentTracks.length,
        }}
        sunoPlaylistUrl={activeSunoPlaylistUrl}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        isSyncingSuno={isSyncingSuno}
        sunoSyncMessage={sunoSyncMessage}
        sunoSyncStatus={sunoSyncStatus}
        onCheckSunoUpdates={handleCheckSunoUpdates}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        embeddedInPortfolio={isEmbedded}
        hideThemeToggle={isEmbedded}
      />

      {/* Right Main Column (offset by sidebar width on lg+) */}
      <div className="lg:pl-60 min-h-screen flex flex-col">
        {/* Streamlined Sticky Top Bar */}
        <header
          id="music-sub-header"
          className="relative lg:sticky z-25 h-16 border-b border-neutral-200 dark:border-white/10 bg-white/85 dark:bg-[#050507]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
              {currentPageTitle}
            </span>
          </div>

          {/* Global Search across YouTube + both Suno playlists */}
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={globalSearchInputRef}
              id="global-search-input"
              type="text"
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              placeholder="Search all songs and lyrics... ( / )"
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/5 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 transition-colors"
              aria-label="Search across YouTube and both Suno playlists"
            />
            {globalSearchQuery && (
              <button
                type="button"
                onClick={() => setGlobalSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-white"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Compact Top-Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              id="header-focus-view-btn"
              type="button"
              onClick={() => setIsFocusOpen(true)}
              className="h-9 px-3 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 hover:bg-neutral-100 dark:hover:bg-white/10 text-xs font-medium text-neutral-800 dark:text-neutral-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              title="Open Fullscreen Focus View"
            >
              <Maximize2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span className="hidden sm:inline">Focus View</span>
            </button>
            <button
              id="header-share-btn"
              type="button"
              onClick={() => setSharingTrack(currentTrack || TRACKS[0])}
              className="h-9 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              title="Share current song"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-36">
          <div className="xl:grid xl:grid-cols-12 xl:gap-8 items-start">
            {/* Primary Column */}
            <div
              className={
                stagePlayerSize === 'sm'
                  ? 'xl:col-span-8 2xl:col-span-9 transition-all duration-300'
                  : stagePlayerSize === 'md'
                  ? 'xl:col-span-7 2xl:col-span-8 transition-all duration-300'
                  : 'xl:col-span-6 transition-all duration-300'
              }
            >
              {globalSearchQuery.trim() !== '' ? (
                <GlobalSearchResults
                  query={globalSearchQuery.trim()}
                  groups={globalSearchGroups}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  isFavorite={isFavorite}
                  onPlayTrack={handlePlayTrack}
                  onToggleFavorite={toggleFavorite}
                  onOpenLyrics={(t) => setLyricsTrack(t)}
                  onOpenShare={(t) => setSharingTrack(t)}
                  onClearSearch={() => setGlobalSearchQuery('')}
                />
              ) : activePage === 'favorites' ? (
                <LibraryCollectionView
                  mode="favorites"
                  tracks={favoriteTracks}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  isFavorite={isFavorite}
                  onPlayTrack={handlePlayTrack}
                  onPlayAll={() => favoriteTracks[0] && activateTrack(favoriteTracks[0])}
                  onShuffle={() => {
                    if (favoriteTracks.length > 0) {
                      activateTrack(
                        favoriteTracks[Math.floor(Math.random() * favoriteTracks.length)]
                      );
                    }
                  }}
                  onToggleFavorite={toggleFavorite}
                  onOpenLyrics={(t) => setLyricsTrack(t)}
                  onOpenShare={(t) => setSharingTrack(t)}
                  onClearCollection={clearFavorites}
                  onBrowseYouTube={() => handleSelectPage('youtube')}
                />
              ) : activePage === 'recent' ? (
                <LibraryCollectionView
                  mode="recent"
                  tracks={recentTracks}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  isFavorite={isFavorite}
                  onPlayTrack={handlePlayTrack}
                  onPlayAll={() => recentTracks[0] && activateTrack(recentTracks[0])}
                  onShuffle={() => {
                    if (recentTracks.length > 0) {
                      activateTrack(
                        recentTracks[Math.floor(Math.random() * recentTracks.length)]
                      );
                    }
                  }}
                  onToggleFavorite={toggleFavorite}
                  onOpenLyrics={(t) => setLyricsTrack(t)}
                  onOpenShare={(t) => setSharingTrack(t)}
                  onClearCollection={clearRecent}
                  onBrowseYouTube={() => handleSelectPage('youtube')}
                />
              ) : activePage === 'socials' ? (
                <SocialsFeedPage
                  isDarkMode={isDarkMode}
                  onSwitchToYouTube={() => handleSelectPage('youtube')}
                  onSwitchToSuno={() => handleSelectPage('suno')}
                />
              ) : activePage === 'suno' || activePage === 'suno-unedited' ? (
                <SunoPage
                  isDarkMode={isDarkMode}
                  playlistKey={activePage}
                  playlistInfo={
                    activePage === 'suno-unedited'
                      ? sunoCatalog.uneditedInfo
                      : sunoCatalog.hitsInfo
                  }
                  tracks={
                    activePage === 'suno-unedited'
                      ? sunoCatalog.uneditedTracks
                      : sunoCatalog.hitsTracks
                  }
                  currentTrack={activeSunoTrack}
                  isPlaying={isPlaying && Boolean(currentTrack?.isSuno)}
                  onPlayTrack={(st) => handlePlaySunoTrack(st, activePage)}
                  onTogglePlayPause={() => setIsPlaying((prev) => !prev)}
                  onTrackChange={(st) => handlePlaySunoTrack(st, activePage)}
                  onSwitchSunoPlaylist={(key) => handleSelectPage(key)}
                  isFavorite={isFavorite}
                  onToggleFavorite={(st) => toggleFavorite(st.id, activePage)}
                  onCheckSunoUpdates={handleCheckSunoUpdates}
                  isSyncingSuno={isSyncingSuno}
                  otherPlaylistLabel={
                    activePage === 'suno'
                      ? sunoCatalog.uneditedInfo.name
                      : sunoCatalog.hitsInfo.name
                  }
                  otherPlaylistCount={
                    activePage === 'suno'
                      ? sunoCatalog.uneditedTracks.length
                      : sunoCatalog.hitsTracks.length
                  }
                />
              ) : (
                <>
                  {/* Streamlined YouTube Playlist Hero Banner */}
                  <section
                    id="youtube-hero-banner"
                    className={`relative overflow-hidden rounded-2xl border mb-7 p-6 sm:p-8 transition-colors ${
                      isDarkMode
                        ? 'bg-gradient-to-br from-neutral-900/90 via-[#0a0a0d] to-neutral-950 border-white/10 shadow-xl'
                        : 'bg-gradient-to-br from-red-50/60 via-white to-neutral-50 border-neutral-200 shadow-sm'
                    }`}
                  >
                    <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8">
                      {/* Playlist Artwork */}
                      <div className="relative shrink-0">
                        <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-xl overflow-hidden shadow-xl border border-white/10 bg-neutral-900">
                          <img
                            src={YOUTUBE_PLAYLIST_INFO.cover}
                            alt={YOUTUBE_PLAYLIST_INFO.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>

                      {/* Playlist Info & Actions */}
                      <div className="flex-1 text-center md:text-left flex flex-col justify-between min-w-0">
                        <div>
                          <p
                            className={`text-xs font-medium mb-2 ${
                              isDarkMode ? 'text-red-400' : 'text-red-600'
                            }`}
                          >
                            <span>Official YouTube Playlist</span>
                            <span aria-hidden="true" className="mx-1.5 opacity-50">
                              ·
                            </span>
                            <span
                              className={`font-mono tabular-nums ${
                                isDarkMode ? 'text-white/70' : 'text-neutral-600'
                              }`}
                            >
                              {TRACKS.length} tracks
                            </span>
                            <span aria-hidden="true" className="mx-1.5 opacity-50">
                              ·
                            </span>
                            <span
                              className={`font-mono tabular-nums ${
                                isDarkMode ? 'text-white/70' : 'text-neutral-600'
                              }`}
                            >
                              {YOUTUBE_PLAYLIST_INFO.totalDurationFormatted}
                            </span>
                          </p>

                          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                            {YOUTUBE_PLAYLIST_INFO.name}
                          </h1>

                          <p
                            className={`mt-1.5 text-sm font-medium ${
                              isDarkMode ? 'text-white/75' : 'text-neutral-700'
                            }`}
                          >
                            {YOUTUBE_PLAYLIST_INFO.channel}
                          </p>

                          <p
                            className={`mt-3 text-sm max-w-2xl leading-relaxed ${
                              isDarkMode ? 'text-white/65' : 'text-neutral-600'
                            }`}
                          >
                            {YOUTUBE_PLAYLIST_INFO.description} Full-length studio recordings,
                            explosive remixes, and introspective anthems.
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                          <button
                            id="youtube-hero-play-all-btn"
                            type="button"
                            onClick={handlePlayAll}
                            className="px-5 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-black font-semibold text-sm flex items-center gap-2 transition-colors active:scale-95 whitespace-nowrap"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            <span>Play All</span>
                          </button>

                          <button
                            id="youtube-hero-shuffle-btn"
                            type="button"
                            onClick={handleShufflePlayAll}
                            className={`px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors active:scale-95 whitespace-nowrap ${
                              isDarkMode
                                ? 'bg-white/5 border-white/10 text-white hover:text-cyan-300 hover:bg-white/10'
                                : 'bg-white border-neutral-300 text-neutral-800 hover:bg-neutral-100'
                            }`}
                          >
                            <Shuffle className="w-4 h-4 text-cyan-400" />
                            <span>Shuffle</span>
                          </button>

                          <a
                            id="youtube-open-official-btn"
                            href={YOUTUBE_PLAYLIST_INFO.playlistUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                              isDarkMode
                                ? 'bg-white/5 border-white/10 text-white/80 hover:text-red-400 hover:bg-white/10'
                                : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-100'
                            }`}
                          >
                            <span>Open YouTube Playlist</span>
                            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* View Mode Header */}
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <p
                      className={`text-sm font-medium tabular-nums ${
                        isDarkMode ? 'text-white/60' : 'text-neutral-600'
                      }`}
                    >
                      Showing {filteredAndSortedTracks.length} of {TRACKS.length} tracks
                    </p>

                    <div
                      className={`flex items-center gap-1 p-1 rounded-lg border ${
                        isDarkMode
                          ? 'border-white/10 bg-white/5'
                          : 'border-neutral-200 bg-neutral-100'
                      }`}
                    >
                      <button
                        id="view-mode-grid"
                        type="button"
                        onClick={() => setViewMode('grid')}
                        className={`p-1.5 px-2.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                          viewMode === 'grid'
                            ? 'bg-cyan-500 text-black font-semibold'
                            : isDarkMode
                            ? 'text-white/60 hover:text-white'
                            : 'text-neutral-600 hover:text-black'
                        }`}
                        aria-label="Grid View"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Grid</span>
                      </button>
                      <button
                        id="view-mode-list"
                        type="button"
                        onClick={() => setViewMode('list')}
                        className={`p-1.5 px-2.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                          viewMode === 'list'
                            ? 'bg-cyan-500 text-black font-semibold'
                            : isDarkMode
                            ? 'text-white/60 hover:text-white'
                            : 'text-neutral-600 hover:text-black'
                        }`}
                        aria-label="List View"
                      >
                        <List className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">List</span>
                      </button>
                    </div>
                  </div>

                  {/* Sorting, Search & Filter Controls */}
                  <SortingAndFilter
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    sortField={sortField}
                    onSortChange={setSortField}
                    selectedCategory={selectedCategory}
                    onCategoryChange={setSelectedCategory}
                    totalResults={filteredAndSortedTracks.length}
                    totalTracks={TRACKS.length}
                    isDarkMode={isDarkMode}
                  />

                  {filteredAndSortedTracks.length > 0 ? (
                    viewMode === 'grid' ? (
                      <div
                        id="tracks-grid-container"
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                      >
                        {filteredAndSortedTracks.map((track) => (
                          <TrackCard
                            key={`${track.id}-${track.index}`}
                            track={track}
                            isPlaying={isPlaying}
                            isCurrentTrack={
                              currentTrack?.id === track.id &&
                              getTrackSource(currentTrack) === 'youtube'
                            }
                            isFavorite={isFavorite(track.id, 'youtube')}
                            onToggleFavorite={(t) => toggleFavorite(t.id, 'youtube')}
                            onPlay={handlePlayTrack}
                            onOpenShare={(t) => setSharingTrack(t)}
                            onOpenDetails={(t) => setDetailedTrack(t)}
                            onOpenLyrics={(t) => setLyricsTrack(t)}
                            isDarkMode={isDarkMode}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        id="tracks-list-container"
                        className={`divide-y border rounded-xl overflow-hidden ${
                          isDarkMode
                            ? 'divide-white/10 border-white/10 bg-[#0d0d10]'
                            : 'divide-neutral-200 border-neutral-200 bg-white'
                        }`}
                      >
                        {filteredAndSortedTracks.map((track) => {
                          const isCurrent =
                            currentTrack?.id === track.id &&
                            getTrackSource(currentTrack) === 'youtube';
                          const fav = isFavorite(track.id, 'youtube');
                          return (
                            <div
                              key={`${track.id}-${track.index}`}
                              id={`track-list-item-${track.id}`}
                              onClick={() => handlePlayTrack(track)}
                              className={`group px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                                isCurrent
                                  ? isDarkMode
                                    ? 'bg-cyan-500/12'
                                    : 'bg-cyan-50'
                                  : isDarkMode
                                  ? 'hover:bg-white/5'
                                  : 'hover:bg-neutral-50'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <span className="w-6 text-center font-mono tabular-nums text-xs text-neutral-400 shrink-0">
                                  {isCurrent && isPlaying ? '▶' : track.index}
                                </span>
                                <img
                                  src={track.thumbnail}
                                  alt={track.title}
                                  className="w-12 h-8 rounded-md object-cover border border-white/10 shrink-0 hidden sm:block"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="min-w-0">
                                  <h4
                                    className={`font-semibold text-sm truncate transition-colors ${
                                      isCurrent
                                        ? 'text-cyan-600 dark:text-cyan-300'
                                        : 'group-hover:text-cyan-600 dark:group-hover:text-cyan-300'
                                    }`}
                                  >
                                    {track.title}
                                  </h4>
                                  <p
                                    className={`text-xs truncate ${
                                      isDarkMode ? 'text-white/50' : 'text-neutral-500'
                                    }`}
                                  >
                                    {track.artist}
                                    <span aria-hidden="true"> · </span>
                                    <span className="capitalize">{track.category}</span>
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <span className="hidden sm:inline text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 mr-2">
                                  {track.duration}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFavorite(track.id, 'youtube');
                                  }}
                                  className={`p-2 rounded-lg transition-colors ${
                                    fav
                                      ? 'text-rose-500'
                                      : 'text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-white/10'
                                  }`}
                                  aria-label={
                                    fav
                                      ? `Remove ${track.title} from favorites`
                                      : `Favorite ${track.title}`
                                  }
                                >
                                  <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                                </button>
                                <button
                                  id={`list-lyrics-btn-${track.id}`}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setLyricsTrack(track);
                                  }}
                                  className="p-2 rounded-lg text-neutral-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                                  aria-label={`View lyrics for ${track.title}`}
                                >
                                  <FileText className="w-4 h-4" />
                                </button>
                                <button
                                  id={`list-share-btn-${track.id}`}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSharingTrack(track);
                                  }}
                                  className="p-2 rounded-lg text-neutral-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                                  aria-label={`Share ${track.title}`}
                                >
                                  <Share2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : (
                    <div
                      id="empty-tracks-state"
                      className={`rounded-2xl border p-12 text-center my-6 ${
                        isDarkMode
                          ? 'bg-white/5 border-white/10'
                          : 'bg-white border-neutral-200'
                      }`}
                    >
                      <Music className="w-10 h-10 mx-auto mb-3 text-cyan-400 opacity-80" />
                      <h3 className="text-base font-bold">No tracks matched your search</h3>
                      <p
                        className={`text-xs mt-1 max-w-sm mx-auto ${
                          isDarkMode ? 'text-white/50' : 'text-neutral-600'
                        }`}
                      >
                        Try clearing your search query or selecting &ldquo;All Tracks&rdquo; to
                        view the complete catalog.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('all');
                          setSortField('playlist');
                        }}
                        className="mt-4 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold transition-colors"
                      >
                        Reset Filters
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Right Column: Desktop XL Stage Mode (with Canvas Frequency Visualizer) */}
            {showcaseTrack && isDesktopXL && (
              <aside
                id="immersive-now-playing-stage-container"
                className={`hidden xl:flex ${
                  stagePlayerSize === 'sm'
                    ? 'xl:col-span-4 2xl:col-span-3'
                    : stagePlayerSize === 'md'
                    ? 'xl:col-span-5 2xl:col-span-4'
                    : 'xl:col-span-6'
                } sticky top-20 transition-all duration-300 justify-end`}
              >
                <div
                  id="immersive-now-playing-stage"
                  className={`w-full rounded-2xl border ${
                    stagePlayerSize === 'sm'
                      ? 'p-4 max-w-[330px]'
                      : stagePlayerSize === 'md'
                      ? 'p-5 max-w-[400px]'
                      : 'p-5 max-w-[490px]'
                  } ml-auto flex flex-col backdrop-blur-xl transition-all shadow-xl relative overflow-hidden ${
                    isDarkMode
                      ? 'bg-[#0b0b0f]/95 border-white/10 text-white'
                      : 'bg-white border-neutral-200 text-neutral-900'
                  }`}
                >
                  {/* Stage Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 w-full mb-3 z-20">
                    <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                      {isPlaying && currentTrack?.id === showcaseTrack.id
                        ? 'Now Playing'
                        : 'Stage Mode'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <div
                        className={`flex items-center p-0.5 rounded-lg border text-xs ${
                          isDarkMode
                            ? 'bg-black/50 border-white/10'
                            : 'bg-neutral-100 border-neutral-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setStageMode('video')}
                          className={`px-2 py-1 rounded-md font-medium text-xs flex items-center gap-1 transition-colors ${
                            stageMode === 'video'
                              ? 'bg-cyan-500 text-black font-semibold'
                              : isDarkMode
                              ? 'text-white/60 hover:text-white'
                              : 'text-neutral-600 hover:text-black'
                          }`}
                          title="Watch Music Video"
                        >
                          <Tv className="w-3 h-3" />
                          <span className={stagePlayerSize === 'sm' ? 'sr-only' : ''}>
                            Video
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageMode('lyrics')}
                          className={`px-2 py-1 rounded-md font-medium text-xs flex items-center gap-1 transition-colors ${
                            stageMode === 'lyrics'
                              ? 'bg-cyan-500 text-black font-semibold'
                              : isDarkMode
                              ? 'text-white/60 hover:text-white'
                              : 'text-neutral-600 hover:text-black'
                          }`}
                          title="View Lyrics"
                        >
                          <FileText className="w-3 h-3" />
                          <span className={stagePlayerSize === 'sm' ? 'sr-only' : ''}>
                            Lyrics
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageMode('artwork')}
                          className={`px-2 py-1 rounded-md font-medium text-xs flex items-center gap-1 transition-colors ${
                            stageMode === 'artwork'
                              ? 'bg-cyan-500 text-black font-semibold'
                              : isDarkMode
                              ? 'text-white/60 hover:text-white'
                              : 'text-neutral-600 hover:text-black'
                          }`}
                          title="View Artwork"
                        >
                          <Disc className="w-3 h-3" />
                          <span className={stagePlayerSize === 'sm' ? 'sr-only' : ''}>Art</span>
                        </button>
                      </div>

                      <div
                        className={`flex items-center p-0.5 rounded-lg border ${
                          isDarkMode
                            ? 'bg-black/50 border-white/10'
                            : 'bg-neutral-100 border-neutral-200'
                        }`}
                        title="Adjust player size"
                      >
                        {(['sm', 'md', 'lg'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => handleStageSizeChange(sz)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase transition-colors ${
                              stagePlayerSize === sz
                                ? 'bg-cyan-500 text-black'
                                : isDarkMode
                                ? 'text-white/50 hover:text-white'
                                : 'text-neutral-500 hover:text-black'
                            }`}
                            aria-label={`Set stage size to ${sz}`}
                          >
                            {sz[0]}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsFocusOpen(true)}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          isDarkMode
                            ? 'bg-black/50 border-white/10 text-white/75 hover:text-cyan-400'
                            : 'bg-neutral-100 border-neutral-200 text-neutral-700 hover:text-cyan-600'
                        }`}
                        title="Open Fullscreen Focus View"
                        aria-label="Open Fullscreen Focus View"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Main Visual Area (omit ShowcaseVideoPlayer while Focus View is open to prevent duplicate playback) */}
                  <div className="relative w-full mb-3.5 z-10">
                    {!isFocusOpen && (
                      <div className={stageMode === 'video' ? 'block' : 'hidden'}>
                        <ShowcaseVideoPlayer
                          track={showcaseTrack}
                          isPlaying={isPlaying && currentTrack?.id === showcaseTrack.id}
                          onPlay={(track) => {
                            if (currentTrack?.id === track.id) {
                              setIsPlaying(true);
                            } else {
                              activateTrack(track);
                            }
                          }}
                          onPause={() => setIsPlaying(false)}
                          onEnded={handleNextInActivePlaylist}
                          isDarkMode={isDarkMode}
                          size={stagePlayerSize}
                          volume={masterVolume}
                          isMuted={isMasterMuted}
                          onTimeUpdate={handleTimeUpdate}
                          seekTarget={seekTarget}
                          onSeekHandled={() => setSeekTarget(null)}
                        />
                      </div>
                    )}

                    {isFocusOpen && stageMode === 'video' && (
                      <div className="w-full aspect-video rounded-xl border border-white/10 bg-neutral-900/60 flex flex-col items-center justify-center text-xs text-white/60 gap-2">
                        <Maximize2 className="w-5 h-5 text-cyan-400" />
                        <span>Playing in Focus View</span>
                      </div>
                    )}

                    {stageMode === 'lyrics' && (
                      <div
                        className={`w-full p-3.5 rounded-xl border ${
                          isDarkMode
                            ? 'border-white/10 bg-neutral-900/80'
                            : 'border-neutral-200 bg-neutral-50'
                        }`}
                      >
                        <LyricsViewer
                          lyrics={getTrackLyrics(showcaseTrack)}
                          title={showcaseTrack.title}
                          artist={showcaseTrack.artist}
                          isDarkMode={isDarkMode}
                          maxHeight="max-h-[400px]"
                        />
                      </div>
                    )}

                    {stageMode === 'artwork' && (
                      <div className="relative w-full aspect-square group">
                        <div className="relative z-10 w-full h-full bg-black border border-white/15 rounded-xl overflow-hidden shadow-lg">
                          <img
                            src={showcaseTrack.thumbnail}
                            alt={showcaseTrack.title}
                            className={`w-full h-full object-cover ${
                              isPlaying && currentTrack?.id === showcaseTrack.id
                                ? 'animate-ken-burns'
                                : ''
                            }`}
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => handlePlayTrack(showcaseTrack)}
                              className="w-12 h-12 rounded-full bg-cyan-400 text-black flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
                              aria-label="Toggle playback"
                            >
                              {isPlaying && currentTrack?.id === showcaseTrack.id ? (
                                <Pause className="w-5 h-5 fill-current" />
                              ) : (
                                <Play className="w-5 h-5 fill-current translate-x-0.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Track Info */}
                  <div className="text-center w-full z-10">
                    <h2
                      className={`${
                        stagePlayerSize === 'sm' ? 'text-base' : 'text-lg'
                      } font-bold tracking-tight truncate`}
                      title={showcaseTrack.title}
                    >
                      {showcaseTrack.title}
                    </h2>
                    <p
                      className={`text-xs mt-0.5 mb-3 ${
                        isDarkMode ? 'text-white/60' : 'text-neutral-500'
                      }`}
                    >
                      {showcaseTrack.artist}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                        #{showcaseTrack.index.toString().padStart(2, '0')}
                      </span>
                    </p>

                    {/* Canvas Frequency Visualizer */}
                    <div className="mb-3.5">
                      <FrequencyVisualizer
                        isPlaying={isPlaying && currentTrack?.id === showcaseTrack.id}
                        isDarkMode={isDarkMode}
                        barCount={stagePlayerSize === 'sm' ? 28 : 38}
                        height={stagePlayerSize === 'sm' ? 42 : 52}
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          toggleFavorite(showcaseTrack.id, getTrackSource(showcaseTrack))
                        }
                        className={`p-2 rounded-lg border transition-colors ${
                          isFavorite(showcaseTrack.id, getTrackSource(showcaseTrack))
                            ? 'bg-rose-500/15 border-rose-400/50 text-rose-500'
                            : isDarkMode
                            ? 'bg-white/5 border-white/10 text-white/75 hover:text-rose-400'
                            : 'bg-neutral-100 border-neutral-200 text-neutral-600 hover:text-rose-600'
                        }`}
                        title="Toggle Favorite"
                        aria-label="Toggle Favorite"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isFavorite(showcaseTrack.id, getTrackSource(showcaseTrack))
                              ? 'fill-current'
                              : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => setLyricsTrack(showcaseTrack)}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Lyrics</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSharingTrack(showcaseTrack)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                          isDarkMode
                            ? 'bg-white/5 border-white/10 text-white/85 hover:bg-white/10'
                            : 'bg-neutral-100 border-neutral-200 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDetailedTrack(showcaseTrack)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                          isDarkMode
                            ? 'bg-white/5 border-white/10 text-white/85 hover:bg-white/10'
                            : 'bg-neutral-100 border-neutral-200 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        <Music className="w-3.5 h-3.5 text-cyan-500" />
                        <span>Story</span>
                      </button>
                    </div>
                  </div>
                </div>
              </aside>
            )}
          </div>

          <SocialFooter isDarkMode={isDarkMode} />
        </main>
      </div>

      {/* Persistent Sticky Bottom Audio Player */}
      <AudioPlayer
        currentTrack={currentTrack}
        playlist={activePlaylistForAudioPlayer}
        allPlaylists={{
          youtube: filteredAndSortedTracks.length > 0 ? filteredAndSortedTracks : TRACKS,
          suno: sunoTracksAsStandard,
          sunoUnedited: sunoUneditedTracksAsStandard,
        }}
        onSwitchPlaylist={(type) => {
          handleSelectPage(type);
          if (type === 'suno' && sunoCatalog.hitsTracks.length > 0) {
            handlePlaySunoTrack(sunoCatalog.hitsTracks[0], 'suno');
          } else if (type === 'suno-unedited' && sunoCatalog.uneditedTracks.length > 0) {
            handlePlaySunoTrack(sunoCatalog.uneditedTracks[0], 'suno-unedited');
          } else if (type === 'youtube' && TRACKS.length > 0) {
            activateTrack(TRACKS[0]);
          }
        }}
        currentPlaylistType={
          currentTrack?.isSuno
            ? currentTrack.sunoPlaylistKey === 'suno-unedited'
              ? 'suno-unedited'
              : 'suno'
            : 'youtube'
        }
        onTrackChange={activateTrack}
        onOpenShare={(track) => setSharingTrack(track)}
        onOpenLyrics={(track) => setLyricsTrack(track)}
        disableInternalPlayback={isDesktopXL || isFocusOpen}
        externalCurrentTime={playbackTime}
        externalDuration={playbackDuration}
        onSeekTo={handleSeekTo}
        onVolumeChange={handleVolumeChange}
        externalVolume={masterVolume}
        externalIsMuted={isMasterMuted}
        onTimeUpdate={handleTimeUpdate}
        isFavorite={isCurrentFavorite}
        onToggleFavorite={
          currentTrack
            ? () => toggleFavorite(currentTrack.id, getTrackSource(currentTrack))
            : undefined
        }
        onOpenFocus={() => setIsFocusOpen(true)}
        isDarkMode={isDarkMode}
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
      />

      {/* Fullscreen Focus View */}
      <FullscreenFocusView
        isOpen={isFocusOpen}
        track={showcaseTrack}
        isPlaying={isPlaying && currentTrack?.id === showcaseTrack?.id}
        isDarkMode={isDarkMode}
        isFavorite={
          showcaseTrack
            ? isFavorite(showcaseTrack.id, getTrackSource(showcaseTrack))
            : false
        }
        volume={masterVolume}
        isMuted={isMasterMuted}
        currentTime={playbackTime}
        duration={playbackDuration || showcaseTrack?.durationSeconds || 180}
        seekTarget={seekTarget}
        onSeekHandled={() => setSeekTarget(null)}
        onSeekTo={handleSeekTo}
        onTimeUpdate={handleTimeUpdate}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        onPrev={handlePrevInActivePlaylist}
        onNext={handleNextInActivePlaylist}
        onEnded={handleNextInActivePlaylist}
        onToggleFavorite={() => {
          if (showcaseTrack) {
            toggleFavorite(showcaseTrack.id, getTrackSource(showcaseTrack));
          }
        }}
        onShare={() => {
          if (showcaseTrack) setSharingTrack(showcaseTrack);
        }}
        onVolumeChange={handleVolumeChange}
        onClose={() => setIsFocusOpen(false)}
      />

      {/* Share Modal */}
      <ShareModal
        track={sharingTrack}
        isOpen={!!sharingTrack}
        onClose={() => setSharingTrack(null)}
        isDarkMode={isDarkMode}
      />

      {/* Track Details & Story Modal */}
      <TrackDetailModal
        track={detailedTrack}
        isOpen={!!detailedTrack}
        onClose={() => setDetailedTrack(null)}
        isPlaying={isPlaying}
        isCurrentTrack={currentTrack?.id === detailedTrack?.id}
        onPlay={handlePlayTrack}
        onOpenShare={(t) => setSharingTrack(t)}
        isDarkMode={isDarkMode}
      />

      {/* Full Song Lyrics Modal */}
      <LyricsModal
        track={lyricsTrack}
        isOpen={!!lyricsTrack}
        onClose={() => setLyricsTrack(null)}
        isDarkMode={isDarkMode}
        isPlaying={isPlaying}
        isCurrentTrack={currentTrack?.id === lyricsTrack?.id}
        onPlay={handlePlayTrack}
        onOpenShare={(t) => setSharingTrack(t)}
      />
    </div>
  );
}
