import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Loader2, Pause, Play, RefreshCw, Sparkles, Video } from 'lucide-react';
import { getTrackLyrics } from '../data/lyrics';
import { SunoTrack, Track } from '../types';

interface SunoVideoPlayerProps {
  track: Track | SunoTrack;
  isPlaying: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  volume?: number;
  isMuted?: boolean;
  seekTarget?: number | null;
  onSeekHandled?: () => void;
  compact?: boolean;
}

export const SunoVideoPlayer: React.FC<SunoVideoPlayerProps> = ({
  track,
  isPlaying,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  volume = 80,
  isMuted = false,
  seekTarget,
  onSeekHandled,
  compact = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLParagraphElement | null>(null);

  const [videoStatus, setVideoStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [probeNonce, setProbeNonce] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const thumbnail = 'thumbnail' in track ? track.thumbnail : track.image;
  const videoSrc =
    'videoUrl' in track && track.videoUrl
      ? track.videoUrl
      : `https://cdn1.suno.ai/${track.id}.mp4`;
  const sunoSongUrl =
    'sunoUrl' in track && track.sunoUrl
      ? track.sunoUrl
      : `https://suno.com/song/${track.id}`;
  const embedBase =
    'embedUrl' in track && track.embedUrl
      ? track.embedUrl
      : `https://suno.com/embed/${track.id}`;
  const sunoEmbedSrc = `${embedBase}${isPlaying ? (embedBase.includes('?') ? '&' : '?') + 'autoplay=1' : ''}`;

  const durationSeconds = useMemo(() => {
    if ('durationSeconds' in track && typeof track.durationSeconds === 'number' && track.durationSeconds > 0) {
      return track.durationSeconds;
    }
    if ('duration' in track && typeof track.duration === 'number' && track.duration > 0) {
      return track.duration;
    }
    return 180;
  }, [track]);

  const lyricLines = useMemo(() => {
    const raw = getTrackLyrics(track);
    if (!raw) return [];
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && line !== '⸻');
  }, [track]);

  // Reset probe when track changes or retry is clicked
  useEffect(() => {
    setVideoStatus('loading');
    setElapsedSeconds(0);
  }, [track.id, probeNonce]);

  // Safety timeout: if native CDN MP4 stalls without loading, switch to 9:16 Stage Video cleanly
  useEffect(() => {
    if (videoStatus !== 'loading') return;
    const timeout = setTimeout(() => {
      setVideoStatus((prev) => (prev === 'loading' ? 'fallback' : prev));
    }, 3500);
    return () => clearTimeout(timeout);
  }, [videoStatus, track.id, probeNonce]);

  // Sync play/pause for native HTML5 video if CDN MP4 loaded successfully
  useEffect(() => {
    if (videoStatus !== 'ready' || !videoRef.current) return;
    if (isPlaying) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [isPlaying, videoStatus, track.id]);

  // Sync volume & mute for native HTML5 video
  useEffect(() => {
    if (videoStatus !== 'ready' || !videoRef.current) return;
    videoRef.current.volume = isMuted ? 0 : volume / 100;
    videoRef.current.muted = isMuted;
  }, [volume, isMuted, videoStatus, track.id]);

  // Handle seek from bottom player scrubber
  useEffect(() => {
    if (seekTarget === null || seekTarget === undefined) return;
    if (videoStatus === 'ready' && videoRef.current) {
      videoRef.current.currentTime = seekTarget;
    } else {
      setElapsedSeconds(Math.max(0, Math.min(durationSeconds, seekTarget)));
    }
    onSeekHandled?.();
  }, [seekTarget, videoStatus, durationSeconds, onSeekHandled]);

  // Elapsed timer for 9:16 Stage Video lyrics sync & bottom scrubber progress
  useEffect(() => {
    if (videoStatus !== 'fallback' || !isPlaying) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 0.5;
        if (next >= durationSeconds) {
          onTimeUpdate?.(durationSeconds, durationSeconds);
          return durationSeconds;
        }
        onTimeUpdate?.(next, durationSeconds);
        return next;
      });
    }, 500);
    return () => clearInterval(timer);
  }, [videoStatus, isPlaying, durationSeconds, onTimeUpdate]);

  // Compute active lyric line index from playback progress
  const activeLineIndex = useMemo(() => {
    if (lyricLines.length === 0 || durationSeconds <= 0) return -1;
    const ratio = Math.min(0.999, Math.max(0, elapsedSeconds / durationSeconds));
    return Math.floor(ratio * lyricLines.length);
  }, [lyricLines.length, elapsedSeconds, durationSeconds]);

  // Smoothly center the active lyric line in the 9:16 teleprompter
  useEffect(() => {
    if (videoStatus !== 'fallback' || !activeLineRef.current || !lyricsContainerRef.current) return;
    const container = lyricsContainerRef.current;
    const target = activeLineRef.current;
    const offsetTop = target.offsetTop - container.clientHeight / 2 + target.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, offsetTop), behavior: 'smooth' });
  }, [activeLineIndex, videoStatus]);

  return (
    <div className="relative w-full h-full bg-black flex flex-col overflow-hidden">
      {/* Native MP4 Video Element (active when CDN allows playback, otherwise switches to 9:16 Stage Video) */}
      {videoStatus !== 'fallback' && (
        <video
          ref={videoRef}
          key={`suno-native-video-${track.id}-${probeNonce}`}
          src={encodeURI(videoSrc)}
          poster={thumbnail}
          controls
          playsInline
          preload="auto"
          className={`w-full h-full object-cover bg-black ${
            videoStatus === 'ready' ? 'block' : 'opacity-0 pointer-events-none absolute inset-0'
          }`}
          onLoadedData={() => {
            setVideoStatus('ready');
          }}
          onCanPlay={() => {
            setVideoStatus('ready');
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (d && !isNaN(d) && d > 0) {
              onTimeUpdate?.(0, d);
            }
          }}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            const d = e.currentTarget.duration;
            if (!isNaN(t)) {
              onTimeUpdate?.(t, isNaN(d) ? durationSeconds : d);
            }
          }}
          onPlay={() => {
            if (!isPlaying) onPlay?.();
          }}
          onPause={() => {
            if (isPlaying) onPause?.();
          }}
          onEnded={() => {
            onEnded?.();
          }}
          onError={() => {
            setVideoStatus('fallback');
          }}
        />
      )}

      {/* Probing state overlay */}
      {videoStatus === 'loading' && (
        <div className="relative flex-1 w-full flex flex-col items-center justify-center bg-neutral-950 overflow-hidden">
          <img
            src={thumbnail}
            alt={track.title}
            className="absolute inset-0 w-full h-full object-cover opacity-40 blur-md scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="relative z-10 flex flex-col items-center gap-2.5 px-4 text-center">
            <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
            <span className="text-xs font-mono uppercase tracking-wider text-white/80">
              Loading 9:16 Video...
            </span>
          </div>
        </div>
      )}

      {/* Native video badge */}
      {videoStatus === 'ready' && (
        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-cyan-300 font-bold pointer-events-none flex items-center gap-1 z-10">
          <Sparkles className="w-3 h-3 text-cyan-400" />
          <span>Suno 9:16 MP4</span>
        </div>
      )}

      {/* Interactive 9:16 Stage Video + Live Lyrics + Suno Audio Dock when CDN MP4 is locked (403) */}
      {videoStatus === 'fallback' && (
        <div className="flex-1 flex flex-col w-full h-full bg-neutral-950 overflow-hidden">
          {/* 9:16 Visual Motion Canvas */}
          <div className="relative flex-1 w-full overflow-hidden flex flex-col justify-between">
            {/* Blurred ambient background */}
            <img
              src={thumbnail}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover blur-2xl opacity-45 scale-125 transition-transform duration-700 ${
                isPlaying ? 'animate-pulse' : ''
              }`}
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-black/95" />

            {/* Ambient Stage Auras */}
            {isPlaying && (
              <>
                <div className="absolute top-1/4 -left-10 w-40 h-40 rounded-full bg-cyan-500/20 blur-3xl animate-pulse pointer-events-none" />
                <div className="absolute bottom-1/4 -right-10 w-40 h-40 rounded-full bg-purple-500/20 blur-3xl animate-pulse pointer-events-none" />
              </>
            )}

            {/* Top Bar Inside 9:16 Stage */}
            <div className="relative z-10 px-2.5 pt-2.5 flex items-center justify-between gap-1.5">
              <div className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md border border-white/15 text-[10px] font-mono text-cyan-300 font-bold flex items-center gap-1">
                <Video className="w-3 h-3 text-cyan-400" />
                <span>9:16 Stage Video</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setProbeNonce((n) => n + 1)}
                  className="p-1 rounded-md bg-black/65 hover:bg-black/90 border border-white/15 text-white/75 hover:text-cyan-300 transition-colors"
                  title="Retry direct CDN MP4"
                  aria-label="Retry direct CDN MP4"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
                <a
                  href={sunoSongUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 rounded-md bg-black/65 hover:bg-cyan-500 hover:text-black border border-white/15 text-[10px] font-mono text-white/85 flex items-center gap-1 transition-colors"
                  title="Open song page on Suno"
                >
                  <span>Suno</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>

            {/* Center Artwork + Play Toggle + Equalizer */}
            <div className="relative z-10 px-3 py-2 flex flex-col items-center gap-2 shrink-0">
              <div
                className={`relative ${
                  compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28'
                } rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl shadow-cyan-500/20 group cursor-pointer`}
                onClick={() => {
                  if (isPlaying) {
                    onPause?.();
                  } else {
                    onPlay?.();
                  }
                }}
              >
                <img
                  src={thumbnail}
                  alt={track.title}
                  className={`w-full h-full object-cover ${isPlaying ? 'animate-ken-burns' : ''}`}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-black/35 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                  <div className="w-9 h-9 rounded-full bg-cyan-400/95 text-black flex items-center justify-center shadow-lg">
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current translate-x-0.5" />
                    )}
                  </div>
                </div>
              </div>

              {/* Reactive Equalizer */}
              <div className="flex items-end gap-1 h-4">
                <span className={`w-1 rounded-full bg-cyan-400 ${isPlaying ? 'animate-eq-1' : 'h-1.5 opacity-40'}`} />
                <span className={`w-1 rounded-full bg-cyan-300 ${isPlaying ? 'animate-eq-2' : 'h-2.5 opacity-40'}`} />
                <span className={`w-1 rounded-full bg-purple-400 ${isPlaying ? 'animate-eq-3' : 'h-1.5 opacity-40'}`} />
                <span className={`w-1 rounded-full bg-cyan-400 ${isPlaying ? 'animate-eq-4' : 'h-3 opacity-40'}`} />
                <span className={`w-1 rounded-full bg-cyan-300 ${isPlaying ? 'animate-eq-5' : 'h-2 opacity-40'}`} />
              </div>
            </div>

            {/* Live Scrolling Lyrics Teleprompter */}
            <div
              ref={lyricsContainerRef}
              className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-2.5 text-center space-y-1.5 scrollbar-none"
            >
              {lyricLines.length > 0 ? (
                lyricLines.map((line, idx) => {
                  const isSection = line.startsWith('[') && line.endsWith(']');
                  const isActive = idx === activeLineIndex && isPlaying;
                  return (
                    <p
                      key={`${idx}-${line.slice(0, 12)}`}
                      ref={idx === activeLineIndex ? activeLineRef : undefined}
                      className={`leading-snug transition-all duration-300 ${
                        isSection
                          ? 'text-[10px] font-mono uppercase tracking-widest text-cyan-400/90 pt-1.5'
                          : isActive
                          ? 'text-xs sm:text-sm font-bold text-white drop-shadow-[0_0_8px_rgba(34,211,238,0.65)] scale-[1.03]'
                          : 'text-[11px] sm:text-xs text-white/65'
                      }`}
                    >
                      {line}
                    </p>
                  );
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-white/60 text-xs">
                  <p className="font-bold text-white">{track.title}</p>
                  <p className="text-[11px] text-cyan-400 mt-0.5">{track.artist}</p>
                </div>
              )}
            </div>
          </div>

          {/* Integrated Suno Audio Player Dock (plays actual Suno audio in 9:16 Video mode) */}
          <div className="w-full h-[104px] shrink-0 border-t border-white/15 bg-black">
            <iframe
              key={`suno-video-audio-dock-${track.id}-${isPlaying ? 'play' : 'idle'}`}
              src={encodeURI(sunoEmbedSrc)}
              title={`Suno Audio - ${track.title}`}
              className="w-full h-full border-0 bg-neutral-950"
              allow="autoplay; encrypted-media; clipboard-write; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
};
