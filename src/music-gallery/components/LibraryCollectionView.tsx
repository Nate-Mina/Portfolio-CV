import React from 'react';
import { Play, Pause, Shuffle, Heart, Clock, Trash2, FileText, Share2 } from 'lucide-react';
import { Track, TrackSource, getTrackSource } from '../types';

interface LibraryCollectionViewProps {
  mode: 'favorites' | 'recent';
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  isFavorite: (id: string, source: TrackSource) => boolean;
  onPlayTrack: (track: Track) => void;
  onPlayAll: () => void;
  onShuffle: () => void;
  onToggleFavorite: (id: string, source: TrackSource) => void;
  onOpenLyrics: (track: Track) => void;
  onOpenShare: (track: Track) => void;
  onClearCollection: () => void;
  onBrowseYouTube: () => void;
}

const sourceLabel = (source: TrackSource) =>
  source === 'youtube'
    ? 'YouTube Gallery'
    : source === 'suno-unedited'
    ? 'Unedited Vocals'
    : 'Suno Top Hits';

export const LibraryCollectionView: React.FC<LibraryCollectionViewProps> = ({
  mode,
  tracks,
  currentTrack,
  isPlaying,
  isFavorite,
  onPlayTrack,
  onPlayAll,
  onShuffle,
  onToggleFavorite,
  onOpenLyrics,
  onOpenShare,
  onClearCollection,
  onBrowseYouTube,
}) => {
  const isFavoritesView = mode === 'favorites';
  const title = isFavoritesView ? 'Favorites' : 'Recently Played';
  const subtitle = isFavoritesView
    ? 'Songs you hearted across YouTube and Suno, saved on this device.'
    : 'Your latest listening history across every playlist, newest first.';

  return (
    <section className="w-full space-y-6" aria-label={title}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-white/10">
        <div>
          <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400 mb-1">
            Your Library
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
            {title}
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {subtitle}
            {tracks.length > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">
                  {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
                </span>
              </>
            )}
          </p>
        </div>

        {tracks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onPlayAll}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play all</span>
            </button>
            <button
              type="button"
              onClick={onShuffle}
              className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 hover:bg-neutral-100 dark:hover:bg-white/10 text-xs font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={onClearCollection}
              className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-white/10 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-500/40 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        )}
      </div>

      {tracks.length === 0 ? (
        <div className="py-20 px-6 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-white/15">
          {isFavoritesView ? (
            <Heart className="w-9 h-9 mx-auto text-neutral-400 dark:text-neutral-500 mb-3" />
          ) : (
            <Clock className="w-9 h-9 mx-auto text-neutral-400 dark:text-neutral-500 mb-3" />
          )}
          <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
            {isFavoritesView ? 'No favorites yet' : 'No listening history yet'}
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
            {isFavoritesView
              ? 'Tap the heart icon on any song to build your personal favorites queue.'
              : 'Play any song from YouTube or Suno and it will appear here automatically.'}
          </p>
          <button
            type="button"
            onClick={onBrowseYouTube}
            className="mt-5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold transition-colors"
          >
            Browse songs
          </button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200 dark:divide-white/10 border border-neutral-200 dark:border-white/10 rounded-xl overflow-hidden bg-white dark:bg-[#0d0d10]">
          {tracks.map((track, idx) => {
            const source = getTrackSource(track);
            const isCurrent =
              currentTrack?.id === track.id && getTrackSource(currentTrack) === source;
            const fav = isFavorite(track.id, source);
            return (
              <div
                key={`${mode}-${source}-${track.id}-${idx}`}
                onClick={() => onPlayTrack(track)}
                className={`group flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 cursor-pointer transition-colors ${
                  isCurrent
                    ? 'bg-cyan-50 dark:bg-cyan-500/12'
                    : 'hover:bg-neutral-50 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="w-6 text-center text-xs font-mono tabular-nums text-neutral-400 shrink-0">
                    {isCurrent && isPlaying ? '▶' : idx + 1}
                  </span>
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
                      <span>{sourceLabel(source)}</span>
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
                    aria-label={fav ? `Remove ${track.title} from favorites` : `Favorite ${track.title}`}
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
                    aria-label={`Lyrics for ${track.title}`}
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
      )}
    </section>
  );
};
