import React, { useEffect, useState } from 'react';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Share2,
  Tv,
  Disc,
  FileText,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Track, getTrackSource } from '../types';
import { getTrackLyrics } from '../data/lyrics';
import { LyricsViewer } from './LyricsViewer';
import { ShowcaseVideoPlayer } from './ShowcaseVideoPlayer';
import { FrequencyVisualizer } from './FrequencyVisualizer';

interface FullscreenFocusViewProps {
  isOpen: boolean;
  track: Track | null;
  isPlaying: boolean;
  isDarkMode: boolean;
  isFavorite: boolean;
  volume: number;
  isMuted: boolean;
  currentTime: number;
  duration: number;
  seekTarget: number | null;
  onSeekHandled: () => void;
  onSeekTo: (time: number) => void;
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEnded: () => void;
  onToggleFavorite: () => void;
  onShare: () => void;
  onVolumeChange: (vol: number, muted: boolean) => void;
  onClose: () => void;
}

const formatTime = (secs: number) => {
  if (!Number.isFinite(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export const FullscreenFocusView: React.FC<FullscreenFocusViewProps> = ({
  isOpen,
  track,
  isPlaying,
  isDarkMode,
  isFavorite,
  volume,
  isMuted,
  currentTime,
  duration,
  seekTarget,
  onSeekHandled,
  onSeekTo,
  onTimeUpdate,
  onTogglePlay,
  onPrev,
  onNext,
  onEnded,
  onToggleFavorite,
  onShare,
  onVolumeChange,
  onClose,
}) => {
  const [mediaMode, setMediaMode] = useState<'video' | 'artwork'>('video');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !track) return null;

  const source = getTrackSource(track);
  const sourceLabel =
    source === 'youtube'
      ? 'YouTube Gallery'
      : source === 'suno-unedited'
      ? 'Suno Unedited Vocals'
      : 'Suno Top Hits';
  const effectiveDuration = duration > 0 ? duration : track.durationSeconds || 180;
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));
  const lyrics = getTrackLyrics(track);

  return (
    <div
      id="fullscreen-focus-view"
      className="fixed inset-0 z-50 flex flex-col bg-[#050507] text-white overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Focus view for ${track.title}`}
    >
      {/* Ambient artwork backdrop */}
      <img
        src={track.thumbnail}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-25 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/75 to-black/95 pointer-events-none" />

      {/* Top Bar */}
      <div className="relative z-10 h-16 px-4 sm:px-8 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0 flex items-center gap-3 text-xs text-white/70">
          <span className="font-semibold text-white whitespace-nowrap shrink-0">Focus View</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{sourceLabel}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="font-mono tabular-nums hidden sm:inline">
            #{track.index.toString().padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/10">
            <button
              type="button"
              onClick={() => setMediaMode('video')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                mediaMode === 'video' ? 'bg-cyan-500 text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Video</span>
            </button>
            <button
              type="button"
              onClick={() => setMediaMode('artwork')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                mediaMode === 'artwork' ? 'bg-cyan-500 text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              <Disc className="w-3.5 h-3.5" />
              <span>Artwork</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            aria-label="Exit Focus View"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto h-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Media + Visualizer + Info */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="w-full flex items-center justify-center">
              {mediaMode === 'video' ? (
                <ShowcaseVideoPlayer
                  track={track}
                  isPlaying={isPlaying}
                  onPlay={() => {
                    if (!isPlaying) onTogglePlay();
                  }}
                  onPause={() => {
                    if (isPlaying) onTogglePlay();
                  }}
                  onEnded={onEnded}
                  isDarkMode={true}
                  size="lg"
                  volume={volume}
                  isMuted={isMuted}
                  onTimeUpdate={onTimeUpdate}
                  seekTarget={seekTarget}
                  onSeekHandled={onSeekHandled}
                />
              ) : (
                <div className="w-full max-w-md aspect-square rounded-2xl overflow-hidden border border-white/15 bg-black shadow-2xl">
                  <img
                    src={track.thumbnail}
                    alt={track.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${isPlaying ? 'animate-ken-burns' : ''}`}
                  />
                </div>
              )}
            </div>

            <div className="text-center lg:text-left">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-balance">
                {track.title}
              </h2>
              <p className="text-sm text-white/65 mt-1">
                {track.artist}
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums text-cyan-300">{track.duration}</span>
              </p>
            </div>

            {/* Canvas Frequency Visualizer */}
            <div className="pt-2">
              <FrequencyVisualizer isPlaying={isPlaying} isDarkMode={isDarkMode || true} barCount={48} height={64} />
            </div>

            {/* Scrubber & Controls */}
            <div className="flex flex-col gap-3 pt-1">
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-white/60">
                <span className="w-10 text-right text-cyan-300">{formatTime(currentTime)}</span>
                <div className="relative flex-1 h-1.5 rounded-full bg-white/15 cursor-pointer">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 pointer-events-none"
                    style={{ width: `${progressPct}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step={0.5}
                    value={Math.min(effectiveDuration, currentTime)}
                    onChange={(e) => onSeekTo(parseFloat(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Seek track position"
                  />
                </div>
                <span className="w-10">{formatTime(effectiveDuration)}</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleFavorite}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors ${
                      isFavorite
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                        : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                    <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onShare}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 border bg-white/5 border-white/10 text-white/80 hover:bg-white/10 transition-colors"
                  >
                    <Share2 className="w-4 h-4 text-cyan-400" />
                    <span>Share</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onPrev}
                    className="p-2.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                    aria-label="Previous track"
                  >
                    <SkipBack className="w-5 h-5 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className="w-12 h-12 rounded-full bg-white text-black hover:bg-cyan-300 flex items-center justify-center shadow-lg transition-transform active:scale-95"
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current translate-x-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onNext}
                    className="p-2.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                    aria-label="Next track"
                  >
                    <SkipForward className="w-5 h-5 fill-current" />
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-2 w-32">
                  <button
                    type="button"
                    onClick={() => onVolumeChange(volume, !isMuted)}
                    className="p-1.5 text-white/70 hover:text-white transition-colors"
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-cyan-400" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      onVolumeChange(v, v === 0);
                    }}
                    className="w-full h-1 bg-white/20 rounded-full appearance-none cursor-pointer accent-cyan-400"
                    aria-label="Volume"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Lyrics Panel */}
          <div className="lg:col-span-5 h-full">
            <div className="rounded-2xl border border-white/10 bg-black/50 backdrop-blur-md p-5 flex flex-col max-h-[calc(100vh-140px)]">
              <div className="flex items-center gap-2 pb-3 mb-3 border-b border-white/10 text-sm font-semibold text-white">
                <FileText className="w-4 h-4 text-cyan-400" />
                <span>Lyrics</span>
              </div>
              {lyrics ? (
                <LyricsViewer
                  lyrics={lyrics}
                  title={track.title}
                  artist={track.artist}
                  isDarkMode={true}
                  maxHeight="max-h-[calc(100vh-230px)]"
                />
              ) : (
                <div className="py-12 text-center text-sm text-white/50">
                  No lyrics available for this track yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
