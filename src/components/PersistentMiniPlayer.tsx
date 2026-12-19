import React from 'react';
import { Music2, Pause, Play, SkipBack, SkipForward, X, ArrowUpRight } from 'lucide-react';
import { Track } from '../music-gallery/types';

export interface PersistentMusicState {
  currentTrack: Track | null;
  isPlaying: boolean;
  hasInteracted: boolean;
  playbackTime: number;
  playbackDuration: number;
}

interface PersistentMiniPlayerProps {
  state: PersistentMusicState;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenMusicTab: () => void;
  onDismiss: () => void;
}

export const PersistentMiniPlayer: React.FC<PersistentMiniPlayerProps> = ({
  state,
  onTogglePlay,
  onPrev,
  onNext,
  onOpenMusicTab,
  onDismiss,
}) => {
  const { currentTrack, isPlaying, hasInteracted, playbackTime, playbackDuration } = state;

  if (!currentTrack || !hasInteracted) return null;

  const progressPct =
    playbackDuration > 0 ? Math.min(100, Math.max(0, (playbackTime / playbackDuration) * 100)) : 0;

  return (
    <aside
      aria-label="Music Mini Player"
      className="fixed bottom-4 left-4 z-40 w-[calc(100vw-2rem)] sm:w-[340px] max-w-[340px] rounded-2xl bg-surface border border-edge-strong shadow-2xl overflow-hidden"
    >
      {/* Progress hairline */}
      <div className="h-0.5 w-full bg-surface-deep">
        <div
          className="h-full bg-emerald-600 dark:bg-emerald-400 transition-[width] duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="px-3 py-2.5 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMusicTab}
          className="relative w-10 h-10 rounded-lg overflow-hidden bg-surface-inset border border-edge shrink-0 cursor-pointer group"
          title="Return to Music Gallery"
        >
          {currentTrack.thumbnailUrl ? (
            <img
              src={currentTrack.thumbnailUrl}
              alt={currentTrack.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-accent-ink">
              <Music2 className="w-4 h-4" />
            </div>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMusicTab}
            className="text-left block w-full cursor-pointer group"
          >
            <div className="text-xs font-mono font-bold text-ink truncate group-hover:text-accent-ink transition-colors">
              {currentTrack.title}
            </div>
            <div className="text-[11px] font-mono text-ink-muted truncate flex items-center gap-1">
              <span>{currentTrack.artist}</span>
              <ArrowUpRight className="w-3 h-3 opacity-60 shrink-0" />
            </div>
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer"
            aria-label="Previous track"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="p-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors cursor-pointer"
            aria-label={isPlaying ? 'Pause track' : 'Play track'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onNext}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer"
            aria-label="Next track"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer ml-0.5"
            aria-label="Pause and close mini player"
            title="Stop & hide mini player"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
