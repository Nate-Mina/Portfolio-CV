import React from 'react';
import { Play, Pause, Heart, Share2, FileText, Search, X } from 'lucide-react';
import { Track, TrackSource, getTrackSource } from '../types';

export interface SearchResultGroup {
  source: TrackSource;
  label: string;
  tracks: Track[];
}

interface GlobalSearchResultsProps {
  query: string;
  groups: SearchResultGroup[];
  currentTrack: Track | null;
  isPlaying: boolean;
  isFavorite: (id: string, source: TrackSource) => boolean;
  onPlayTrack: (track: Track) => void;
  onToggleFavorite: (id: string, source: TrackSource) => void;
  onOpenLyrics: (track: Track) => void;
  onOpenShare: (track: Track) => void;
  onClearSearch: () => void;
}

export const GlobalSearchResults: React.FC<GlobalSearchResultsProps> = ({
  query,
  groups,
  currentTrack,
  isPlaying,
  isFavorite,
  onPlayTrack,
  onToggleFavorite,
  onOpenLyrics,
  onOpenShare,
  onClearSearch,
}) => {
  const totalMatches = groups.reduce((acc, g) => acc + g.tracks.length, 0);

  return (
    <section className="w-full space-y-6" aria-label="Global search results">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Search results for &ldquo;{query}&rdquo;
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
            {totalMatches} {totalMatches === 1 ? 'track' : 'tracks'} across YouTube and Suno playlists
          </p>
        </div>

        <button
          type="button"
          onClick={onClearSearch}
          className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 hover:bg-neutral-100 dark:hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          <span>Clear search</span>
        </button>
      </div>

      {totalMatches === 0 ? (
        <div className="py-20 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-white/15">
          <Search className="w-9 h-9 mx-auto text-neutral-400 dark:text-neutral-500 mb-3" />
          <p className="text-base font-semibold text-neutral-900 dark:text-white">
            No matching songs found
          </p>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Try a different title, lyric line, or style keyword.
          </p>
          <button
            type="button"
            onClick={onClearSearch}
            className="mt-4 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold transition-colors"
          >
            Reset search
          </button>
        </div>
      ) : (
        groups
          .filter((g) => g.tracks.length > 0)
          .map((group) => (
            <div key={group.source} className="space-y-2">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
                  {group.label}
                </h2>
                <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {group.tracks.length}
                </span>
              </div>

              <div className="divide-y divide-neutral-200 dark:divide-white/10 border border-neutral-200 dark:border-white/10 rounded-xl overflow-hidden bg-white dark:bg-[#0d0d10]">
                {group.tracks.map((track) => {
                  const source = getTrackSource(track);
                  const isCurrent =
                    currentTrack?.id === track.id && getTrackSource(currentTrack) === source;
                  const fav = isFavorite(track.id, source);
                  return (
                    <div
                      key={`${source}-${track.id}-${track.index}`}
                      onClick={() => onPlayTrack(track)}
                      className={`group flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-cyan-50 dark:bg-cyan-500/12'
                          : 'hover:bg-neutral-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-neutral-900">
                          <img
                            src={track.thumbnail}
                            alt={track.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div
                            className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                              isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            {isCurrent && isPlaying ? (
                              <Pause className="w-4 h-4 text-cyan-300 fill-current" />
                            ) : (
                              <Play className="w-4 h-4 text-white fill-current translate-x-0.5" />
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              isCurrent
                                ? 'text-cyan-700 dark:text-cyan-300'
                                : 'text-neutral-900 dark:text-white'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {track.artist}
                            <span aria-hidden="true"> · </span>
                            <span>{group.label}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">#{track.index}</span>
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
                            onToggleFavorite(track.id, source);
                          }}
                          className={`p-2 rounded-lg transition-colors ${
                            fav
                              ? 'text-rose-500'
                              : 'text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-white/10'
                          }`}
                          aria-label={fav ? `Remove ${track.title} from favorites` : `Add ${track.title} to favorites`}
                        >
                          <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenLyrics(track);
                          }}
                          className="p-2 rounded-lg text-neutral-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                          aria-label={`View lyrics for ${track.title}`}
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenShare(track);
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
            </div>
          ))
      )}
    </section>
  );
};
