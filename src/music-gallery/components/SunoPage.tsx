import React, { useState, useMemo } from 'react';
import {
  SUNO_TRACKS,
  SUNO_PLAYLIST_INFO,
  SUNO_UNEDITED_TRACKS,
  SUNO_UNEDITED_PLAYLIST_INFO,
} from '../data/sunoData';
import { SunoPlaylistInfo, SunoTrack, TrackSource } from '../types';
import { SunoTrackCard } from './SunoTrackCard';
import { SunoLyricsModal } from './SunoLyricsModal';
import { SunoEmbedModal } from './SunoEmbedModal';
import { SunoShareModal } from './SunoShareModal';
import {
  Play,
  Shuffle,
  Search,
  LayoutGrid,
  List,
  ExternalLink,
  Share2,
  Music,
  FileText,
  Tv,
  Heart,
  RefreshCw,
} from 'lucide-react';

interface SunoPageProps {
  isDarkMode: boolean;
  playlistKey?: 'suno' | 'suno-unedited';
  playlistInfo?: SunoPlaylistInfo;
  tracks?: SunoTrack[];
  currentTrack: SunoTrack | null;
  isPlaying: boolean;
  onPlayTrack: (track: SunoTrack) => void;
  onTogglePlayPause: () => void;
  onTrackChange: (track: SunoTrack) => void;
  onSwitchToYouTube?: () => void;
  onSwitchSunoPlaylist?: (key: 'suno' | 'suno-unedited') => void;
  isFavorite?: (id: string, source: TrackSource) => boolean;
  onToggleFavorite?: (track: SunoTrack) => void;
  onCheckSunoUpdates?: () => void;
  isSyncingSuno?: boolean;
  otherPlaylistLabel?: string;
  otherPlaylistCount?: number;
}

export const SunoPage: React.FC<SunoPageProps> = ({
  isDarkMode,
  playlistKey = 'suno',
  playlistInfo = SUNO_PLAYLIST_INFO,
  tracks = SUNO_TRACKS,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onTogglePlayPause,
  onSwitchSunoPlaylist,
  isFavorite,
  onToggleFavorite,
  onCheckSunoUpdates,
  isSyncingSuno = false,
  otherPlaylistLabel,
  otherPlaylistCount,
}) => {
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'index' | 'title' | 'duration-desc' | 'duration-asc'>('index');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Modals
  const [lyricsTrack, setLyricsTrack] = useState<SunoTrack | null>(null);
  const [embedTrack, setEmbedTrack] = useState<SunoTrack | null>(null);
  const [shareTrack, setShareTrack] = useState<SunoTrack | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Genre tags extracted from tracks
  const availableTags = useMemo(() => {
    return [
      { id: 'all', label: 'All Tracks' },
      { id: 'alt-drill', label: 'Alt-Drill & Trap' },
      { id: 'rock', label: 'Rock & Alt Pop' },
      { id: 'hip-hop', label: 'Rap & Hip-Hop' },
      { id: 'duet', label: 'Duets' },
      { id: 'ballad', label: 'Ballads & Acoustic' },
    ];
  }, []);

  const formattedTotalDuration = useMemo(() => {
    const totalSecs = playlistInfo.totalDurationSeconds || tracks.reduce((acc, t) => acc + t.duration, 0);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    return hrs > 0 ? `${hrs} hr ${mins} min` : `${mins} min`;
  }, [playlistInfo.totalDurationSeconds, tracks]);

  // Filter & Sort Tracks
  const filteredTracks = useMemo(() => {
    let list = [...tracks];

    // Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          t.lyrics.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (selectedTag !== 'all') {
      list = list.filter((t) => {
        const fullText = (t.tags.join(' ') + ' ' + t.title + ' ' + t.lyrics).toLowerCase();
        if (selectedTag === 'alt-drill') {
          return fullText.includes('drill') || fullText.includes('trap') || fullText.includes('dubstep');
        }
        if (selectedTag === 'rock') {
          return fullText.includes('rock') || fullText.includes('pop') || fullText.includes('punk');
        }
        if (selectedTag === 'hip-hop') {
          return fullText.includes('rap') || fullText.includes('hip-hop') || fullText.includes('hip hop');
        }
        if (selectedTag === 'duet') {
          return fullText.includes('duet') || fullText.includes('female vocals');
        }
        if (selectedTag === 'ballad') {
          return fullText.includes('ballad') || fullText.includes('acoustic') || fullText.includes('piano');
        }
        return true;
      });
    }

    // Sort
    list.sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'duration-desc') {
        return b.duration - a.duration;
      }
      if (sortBy === 'duration-asc') {
        return a.duration - b.duration;
      }
      return a.index - b.index;
    });

    return list;
  }, [tracks, searchQuery, selectedTag, sortBy]);

  // Quick Play All / Shuffle All
  const handlePlayAll = () => {
    if (filteredTracks.length > 0) {
      onPlayTrack(filteredTracks[0]);
    }
  };

  const handleShufflePlayAll = () => {
    if (filteredTracks.length > 0) {
      const randomIndex = Math.floor(Math.random() * filteredTracks.length);
      onPlayTrack(filteredTracks[randomIndex]);
    }
  };

  const handleOpenEmbed = (track: SunoTrack) => {
    if (isPlaying) {
      onTogglePlayPause();
    }
    setEmbedTrack(track);
  };

  return (
    <div className="w-full flex flex-col">
      {/* Hero Banner Section */}
      <section
        id="suno-hero-banner"
        className={`relative overflow-hidden rounded-2xl border mb-7 p-6 sm:p-8 transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-neutral-900/90 via-[#0a0a0d] to-neutral-950 border-white/10 shadow-xl'
            : 'bg-gradient-to-br from-cyan-50/70 via-white to-neutral-50 border-neutral-200 shadow-sm'
        }`}
      >
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8">
          {/* Playlist Artwork */}
          <div className="relative shrink-0">
            <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-xl overflow-hidden shadow-xl border border-white/10 bg-neutral-900">
              <img
                src={playlistInfo.cover}
                alt={playlistInfo.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Playlist Meta & Actions */}
          <div className="flex-1 text-center md:text-left flex flex-col justify-between min-w-0">
            <div>
              {/* Inline unboxed metadata */}
              <p
                className={`text-xs font-medium mb-2 ${
                  isDarkMode ? 'text-cyan-400' : 'text-cyan-700'
                }`}
              >
                <span>{playlistKey === 'suno-unedited' ? 'Suno Unedited Vocals' : 'Suno Top Hits'}</span>
                <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                <span className={`font-mono tabular-nums ${isDarkMode ? 'text-white/70' : 'text-neutral-600'}`}>
                  {tracks.length} tracks
                </span>
                <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                <span className={`font-mono tabular-nums ${isDarkMode ? 'text-white/70' : 'text-neutral-600'}`}>
                  {formattedTotalDuration}
                </span>
              </p>

              {/* Title */}
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                {playlistInfo.name}
              </h1>

              <p
                className={`mt-1.5 text-sm font-medium ${
                  isDarkMode ? 'text-white/75' : 'text-neutral-700'
                }`}
              >
                {playlistInfo.user_display_name}
              </p>

              {/* Description */}
              <p
                className={`mt-3 text-sm max-w-2xl leading-relaxed ${
                  isDarkMode ? 'text-white/65' : 'text-neutral-600'
                }`}
              >
                {playlistInfo.description ? `${playlistInfo.description}. ` : ''}
                {playlistKey === 'suno-unedited'
                  ? 'Unfiltered vocal performances, raw studio takes, and alternate versions from DomInNATEly.'
                  : 'Stream the official Suno audio collection featuring guitars, dual vocal anthems, trap beats, and psychological lyricism.'}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
              <button
                id="suno-play-all-btn"
                type="button"
                onClick={handlePlayAll}
                className="px-5 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-black font-semibold text-sm flex items-center gap-2 transition-colors active:scale-95 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play All</span>
              </button>

              <button
                id="suno-shuffle-all-btn"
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

              {onCheckSunoUpdates && (
                <button
                  id="suno-check-updates-btn"
                  type="button"
                  onClick={onCheckSunoUpdates}
                  disabled={isSyncingSuno}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap ${
                    isDarkMode
                      ? 'bg-white/5 border-white/10 text-cyan-300 hover:bg-white/10'
                      : 'bg-white border-neutral-300 text-cyan-700 hover:bg-neutral-100'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSuno ? 'animate-spin' : ''}`} />
                  <span>{isSyncingSuno ? 'Checking...' : 'Check for New Songs'}</span>
                </button>
              )}

              <a
                id="suno-open-official-btn"
                href={playlistInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 text-white/80 hover:text-cyan-300 hover:bg-white/10'
                    : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <span>Open on Suno</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>

              {onSwitchSunoPlaylist && (
                <button
                  id="switch-suno-playlist-hero-btn"
                  type="button"
                  onClick={() =>
                    onSwitchSunoPlaylist(playlistKey === 'suno' ? 'suno-unedited' : 'suno')
                  }
                  className={`px-3.5 py-2 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    isDarkMode
                      ? 'bg-white/5 border-white/10 text-white/80 hover:text-cyan-300 hover:bg-white/10'
                      : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <span>
                    {otherPlaylistLabel ||
                      (playlistKey === 'suno'
                        ? SUNO_UNEDITED_PLAYLIST_INFO.name
                        : SUNO_PLAYLIST_INFO.name)}{' '}
                    ({otherPlaylistCount ?? (playlistKey === 'suno' ? SUNO_UNEDITED_TRACKS.length : SUNO_TRACKS.length)})
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShareTrack(null);
                  setIsShareOpen(true);
                }}
                className={`p-2 rounded-lg border transition-colors ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 text-white/80 hover:text-cyan-300 hover:bg-white/10'
                    : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-100'
                }`}
                title="Share Playlist"
                aria-label="Share Playlist"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Search, Filter & View Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
          <input
            id="suno-search-input"
            type="text"
            placeholder="Search Suno tracks, lyrics, styles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm border focus:outline-none transition-colors ${
              isDarkMode
                ? 'bg-neutral-900 border-white/10 text-white placeholder-white/40 focus:border-cyan-400/60'
                : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:border-cyan-500'
            }`}
          />
        </div>

        {/* Right side: Sort & View Mode */}
        <div className="flex items-center justify-between sm:justify-end gap-3">
          {/* Sort Dropdown */}
          <select
            id="suno-sort-select"
            value={sortBy}
            onChange={(e: any) => setSortBy(e.target.value)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border focus:outline-none cursor-pointer ${
              isDarkMode
                ? 'bg-neutral-900 border-white/10 text-white'
                : 'bg-white border-neutral-300 text-neutral-800'
            }`}
          >
            <option value="index">Tracklist Order (#1 - #{tracks.length})</option>
            <option value="title">Title (A to Z)</option>
            <option value="duration-desc">Duration (Longest first)</option>
            <option value="duration-asc">Duration (Shortest first)</option>
          </select>

          {/* View Mode Toggle */}
          <div
            className={`flex items-center p-1 rounded-xl border ${
              isDarkMode ? 'border-white/10 bg-white/5' : 'border-neutral-300 bg-neutral-100'
            }`}
          >
            <button
              id="suno-view-grid"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'grid'
                  ? 'bg-cyan-500 text-black shadow-sm'
                  : isDarkMode
                  ? 'text-white/60 hover:text-white'
                  : 'text-neutral-600 hover:text-black'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              id="suno-view-list"
              onClick={() => setViewMode('list')}
              className={`p-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'list'
                  ? 'bg-cyan-500 text-black shadow-sm'
                  : isDarkMode
                  ? 'text-white/60 hover:text-white'
                  : 'text-neutral-600 hover:text-black'
              }`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>
        </div>
      </div>

      {/* Genre Filter Tags */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 custom-scrollbar">
        {availableTags.map((t) => (
          <button
            key={t.id}
            id={`suno-filter-tag-${t.id}`}
            onClick={() => setSelectedTag(t.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border ${
              selectedTag === t.id
                ? 'bg-cyan-500 text-black border-cyan-400 font-bold shadow-md shadow-cyan-500/20'
                : isDarkMode
                ? 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            {t.label}
          </button>
        ))}
        <span className="text-[11px] font-mono opacity-50 ml-auto whitespace-nowrap">
          Showing {filteredTracks.length} of {tracks.length} tracks
        </span>
      </div>

      {/* Tracks Grid or List */}
      {filteredTracks.length > 0 ? (
        viewMode === 'grid' ? (
          <div
            id="suno-tracks-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {filteredTracks.map((track) => (
              <SunoTrackCard
                key={`${playlistKey}-${track.id}-${track.index}`}
                track={track}
                isPlaying={isPlaying}
                isCurrentTrack={currentTrack?.id === track.id}
                isFavorite={isFavorite ? isFavorite(track.id, playlistKey) : false}
                onToggleFavorite={onToggleFavorite}
                onPlay={(t) => onPlayTrack(t)}
                onOpenLyrics={(t) => setLyricsTrack(t)}
                onOpenEmbed={handleOpenEmbed}
                onOpenShare={(t) => {
                  setShareTrack(t);
                  setIsShareOpen(true);
                }}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        ) : (
          /* List View */
          <div id="suno-tracks-list" className="flex flex-col gap-2.5">
            {/* Table Column Header matching Clean Minimal UI */}
            <div
              className={`grid grid-cols-12 text-[10px] uppercase tracking-[0.2em] font-bold px-4 py-2 ${
                isDarkMode ? 'text-white/40' : 'text-neutral-500'
              }`}
            >
              <div className="col-span-1 text-center">#</div>
              <div className="col-span-8 sm:col-span-9">Track Name</div>
              <div className="col-span-3 sm:col-span-2 text-right">Duration</div>
            </div>

            {filteredTracks.map((track) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={`${track.id}-${track.index}`}
                  id={`suno-list-item-${track.id}`}
                  onClick={() => onPlayTrack(track)}
                  className={`group p-3 sm:p-3.5 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                    isCurrent
                      ? isDarkMode
                        ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-300'
                        : 'bg-cyan-50 border-cyan-300 text-cyan-900'
                      : isDarkMode
                      ? 'bg-neutral-900/50 border-white/5 hover:border-white/15 hover:bg-neutral-900'
                      : 'bg-white border-neutral-200 hover:border-neutral-300 shadow-sm'
                  }`}
                >
                  {/* Left info */}
                  <div className="grid grid-cols-12 items-center flex-1 min-w-0">
                    {/* Index or play icon */}
                    <div className="col-span-1 flex items-center justify-center font-mono text-xs opacity-70 tabular-nums">
                      {isCurrent && isPlaying ? (
                        <Play className="w-3.5 h-3.5 fill-cyan-400 text-cyan-400" />
                      ) : (
                        <span>{track.index}</span>
                      )}
                    </div>

                    {/* Image & Title */}
                    <div className="col-span-8 sm:col-span-9 flex items-center gap-3 min-w-0 pr-3">
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-neutral-900">
                        <img
                          src={track.image}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="w-3.5 h-3.5 fill-white text-white" />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h4
                          className={`font-bold text-xs sm:text-sm truncate transition-colors ${
                            isCurrent ? 'text-cyan-400' : 'group-hover:text-cyan-400'
                          }`}
                        >
                          {track.title}
                        </h4>
                      </div>
                    </div>

                    {/* Duration */}
                    <div className="col-span-3 sm:col-span-2 text-right font-mono tabular-nums text-xs opacity-75">
                      {track.durationFormatted}
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-1.5 ml-2">
                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(track);
                        }}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          isFavorite?.(track.id, playlistKey)
                            ? 'border-rose-400/50 text-rose-500'
                            : isDarkMode
                            ? 'border-white/10 text-white/60 hover:text-rose-400 hover:border-rose-400/40'
                            : 'border-neutral-200 text-neutral-500 hover:text-rose-600'
                        }`}
                        title={isFavorite?.(track.id, playlistKey) ? 'Remove from Favorites' : 'Add to Favorites'}
                        aria-label={isFavorite?.(track.id, playlistKey) ? `Remove ${track.title} from favorites` : `Favorite ${track.title}`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFavorite?.(track.id, playlistKey) ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setLyricsTrack(track);
                      }}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        isDarkMode
                          ? 'border-white/10 hover:border-cyan-400 hover:text-cyan-400'
                          : 'border-neutral-200 hover:border-cyan-500 hover:text-cyan-600'
                      }`}
                      title="Lyrics"
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEmbed(track);
                      }}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        isDarkMode
                          ? 'border-white/10 hover:border-cyan-400 hover:text-cyan-400'
                          : 'border-neutral-200 hover:border-cyan-500 hover:text-cyan-600'
                      }`}
                      title="Watch Video"
                    >
                      <Tv className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShareTrack(track);
                        setIsShareOpen(true);
                      }}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        isDarkMode
                          ? 'border-white/10 hover:border-cyan-400 hover:text-cyan-400'
                          : 'border-neutral-200 hover:border-cyan-500 hover:text-cyan-600'
                      }`}
                      title="Share"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="py-20 text-center rounded-2xl border border-dashed border-white/15 my-6">
          <Music className="w-10 h-10 mx-auto text-cyan-400/50 mb-3" />
          <p className="font-bold text-base">No tracks found matching "{searchQuery}"</p>
          <p className="text-xs opacity-60 mt-1">Try clearing your search query or selecting "All Tracks"</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedTag('all');
            }}
            className="mt-4 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Modals */}
      <SunoLyricsModal
        track={lyricsTrack}
        onClose={() => setLyricsTrack(null)}
        isDarkMode={isDarkMode}
        onPlayTrack={(t) => onPlayTrack(t)}
        isPlaying={isPlaying}
        isCurrentTrack={currentTrack?.id === lyricsTrack?.id}
      />

      <SunoEmbedModal
        track={embedTrack}
        onClose={() => setEmbedTrack(null)}
        isDarkMode={isDarkMode}
        playlistInfo={playlistInfo}
      />

      <SunoShareModal
        track={shareTrack}
        isOpen={isShareOpen}
        onClose={() => {
          setIsShareOpen(false);
          setShareTrack(null);
        }}
        isDarkMode={isDarkMode}
        playlistInfo={playlistInfo}
        playlistKey={playlistKey}
      />
    </div>
  );
};
