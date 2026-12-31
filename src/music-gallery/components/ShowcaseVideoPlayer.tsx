import React, { useRef, useEffect, useState } from 'react';
import { Track, SunoTrack } from '../types';
import { Tv, Video, Disc3, Download, ExternalLink, Loader2 } from 'lucide-react';
import { downloadSunoMp4 } from '../utils/downloadSunoMp4';
import { SunoVideoPlayer } from './SunoVideoPlayer';

interface ShowcaseVideoPlayerProps {
  track: Track | SunoTrack;
  isPlaying: boolean;
  onPlay: (track: any) => void;
  onPause: () => void;
  onEnded?: () => void;
  isDarkMode: boolean;
  volume?: number;
  isMuted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  seekTarget?: number | null;
  onSeekHandled?: () => void;
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export const ShowcaseVideoPlayer: React.FC<ShowcaseVideoPlayerProps> = ({
  track,
  isPlaying,
  onPlay,
  onPause,
  onEnded,
  isDarkMode: _isDarkMode,
  volume = 80,
  isMuted = false,
  size = 'sm',
  onTimeUpdate,
  seekTarget,
  onSeekHandled,
}) => {
  const isSuno = Boolean('isSuno' in track ? track.isSuno : track.audioUrl || track.videoUrl);
  const [sunoPlayerMode, setSunoPlayerMode] = useState<'embed' | 'video'>('embed');
  const [isDownloadingMp4, setIsDownloadingMp4] = useState(false);
  const [downloadFallbackUrl, setDownloadFallbackUrl] = useState<string | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const isYtReadyRef = useRef<boolean>(false);
  const pendingTrackIdRef = useRef<string | null>(null);
  const pendingPlayRef = useRef<boolean>(false);
  const loadedYtVideoIdRef = useRef<string | null>(null);

  useEffect(() => {
    setDownloadFallbackUrl(null);
  }, [track.id]);

  // Sync refs to avoid stale closures in YouTube event listeners
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const trackIdRef = useRef(track.id);
  trackIdRef.current = track.id;
  const trackRef = useRef(track);
  trackRef.current = track;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const onPlayRef = useRef(onPlay);
  onPlayRef.current = onPlay;
  const onPauseRef = useRef(onPause);
  onPauseRef.current = onPause;
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;

  // Helper to trigger playback safely on YouTube player
  const syncYouTubePlayback = (trackId: string, shouldPlay: boolean) => {
    if (!ytPlayerRef.current || !isYtReadyRef.current) {
      pendingPlayRef.current = shouldPlay;
      pendingTrackIdRef.current = trackId;
      return;
    }
    try {
      const trackChanged = loadedYtVideoIdRef.current !== trackId;
      if (trackChanged) {
        loadedYtVideoIdRef.current = trackId;
        if (shouldPlay) {
          if (typeof ytPlayerRef.current.loadVideoById === 'function') {
            ytPlayerRef.current.loadVideoById(trackId);
          }
        } else if (typeof ytPlayerRef.current.cueVideoById === 'function') {
          ytPlayerRef.current.cueVideoById(trackId);
        }
        return;
      }

      const state =
        typeof ytPlayerRef.current.getPlayerState === 'function'
          ? ytPlayerRef.current.getPlayerState()
          : -1;
      if (shouldPlay) {
        if (state !== 1 && typeof ytPlayerRef.current.playVideo === 'function') {
          ytPlayerRef.current.playVideo();
        }
      } else {
        if (state === 1 && typeof ytPlayerRef.current.pauseVideo === 'function') {
          ytPlayerRef.current.pauseVideo();
        }
      }
    } catch (err) {
      console.warn('Error syncing YouTube playback:', err);
    }
  };

  // Initialize YouTube Player inside Showcase stage
  useEffect(() => {
    if (isSuno) return;

    let retryCount = 0;
    let timer: any = null;

    const setupYT = () => {
      if (!window.YT || !window.YT.Player) {
        if (retryCount++ < 60) {
          timer = setTimeout(setupYT, 100);
        }
        return;
      }

      const container = ytContainerRef.current;
      if (!container) return;

      // Clean existing inner content before instantiating
      container.innerHTML = '';
      const slot = document.createElement('div');
      slot.id = 'yt-showcase-player-slot';
      slot.style.width = '100%';
      slot.style.height = '100%';
      container.appendChild(slot);

      const safeOrigin =
        typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null'
          ? window.location.origin
          : undefined;

      try {
        ytPlayerRef.current = new window.YT.Player(slot, {
          height: '100%',
          width: '100%',
          videoId: track.id,
          playerVars: {
            autoplay: isPlayingRef.current ? 1 : 0,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            ...(safeOrigin ? { origin: safeOrigin } : {}),
          },
          events: {
            onReady: (event: any) => {
              isYtReadyRef.current = true;
              try {
                if (isMutedRef.current) {
                  event.target.mute();
                } else {
                  event.target.unMute();
                  event.target.setVolume(volumeRef.current);
                }

                const targetId = pendingTrackIdRef.current || trackIdRef.current;
                const initialVideoId = trackIdRef.current;
                pendingTrackIdRef.current = null;
                loadedYtVideoIdRef.current = targetId;

                if (isPlayingRef.current || pendingPlayRef.current) {
                  pendingPlayRef.current = false;
                  if (targetId !== initialVideoId && typeof event.target.loadVideoById === 'function') {
                    event.target.loadVideoById(targetId);
                  } else if (typeof event.target.playVideo === 'function') {
                    event.target.playVideo();
                  }
                } else if (targetId !== initialVideoId && typeof event.target.cueVideoById === 'function') {
                  event.target.cueVideoById(targetId);
                }
              } catch (err) {
                console.warn('onReady setup notice:', err);
              }
            },
            onStateChange: (event: any) => {
              // 1 = playing, 2 = paused, 0 = ended
              if (event.data === 1) {
                onPlayRef.current(trackRef.current);
                if (typeof event.target?.getDuration === 'function') {
                  const d = event.target.getDuration();
                  const c = event.target.getCurrentTime ? event.target.getCurrentTime() : 0;
                  if (d && d > 0) {
                    onTimeUpdateRef.current?.(c, d);
                  }
                }
              } else if (event.data === 2) {
                onPauseRef.current();
              } else if (event.data === 0) {
                onEndedRef.current?.();
              }
            },
            onError: (err: any) => {
              console.warn('YouTube player showcase event notice:', err);
            },
          },
        });
      } catch (e) {
        console.warn('Error setting up YouTube showcase player:', e);
      }
    };

    if (window.YT && window.YT.Player) {
      setupYT();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        setupYT();
      };
      setupYT();
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (ytPlayerRef.current && typeof ytPlayerRef.current.destroy === 'function') {
        try {
          ytPlayerRef.current.destroy();
        } catch (e) {}
      }
      ytPlayerRef.current = null;
      isYtReadyRef.current = false;
      loadedYtVideoIdRef.current = null;
    };
  }, [isSuno]);

  // Synchronize YouTube track selection and play/pause state cleanly
  useEffect(() => {
    if (isSuno) return;
    syncYouTubePlayback(track.id, isPlaying);
  }, [track.id, isPlaying, isSuno]);

  // Volume & Mute sync for YouTube
  useEffect(() => {
    if (isSuno) return;

    if (ytPlayerRef.current && isYtReadyRef.current) {
      try {
        if (isMuted && typeof ytPlayerRef.current.mute === 'function') {
          ytPlayerRef.current.mute();
        } else if (!isMuted && typeof ytPlayerRef.current.unMute === 'function') {
          ytPlayerRef.current.unMute();
          if (typeof ytPlayerRef.current.setVolume === 'function') {
            ytPlayerRef.current.setVolume(volume);
          }
        }
      } catch (err) {}
    }
  }, [volume, isMuted, isSuno]);

  // Periodic polling for YouTube playback progress to sync bottom scrubber
  useEffect(() => {
    if (isSuno) return;

    let interval: any = null;
    if (isPlaying) {
      interval = setInterval(() => {
        if (
          ytPlayerRef.current &&
          isYtReadyRef.current &&
          typeof ytPlayerRef.current.getCurrentTime === 'function'
        ) {
          try {
            const curr = ytPlayerRef.current.getCurrentTime();
            const dur = typeof ytPlayerRef.current.getDuration === 'function' ? ytPlayerRef.current.getDuration() : 0;
            if (curr !== undefined && !isNaN(curr)) {
              onTimeUpdateRef.current?.(curr, dur || 0);
            }
          } catch (e) {}
        }
      }, 250);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSuno, isPlaying]);

  // Handle Seek Target from Bottom Player Scrubber (YouTube handled here; Suno video handled inside SunoVideoPlayer)
  useEffect(() => {
    if (seekTarget === null || seekTarget === undefined) return;
    if (isSuno) {
      if (sunoPlayerMode !== 'video') {
        onSeekHandled?.();
      }
      return;
    }
    if (
      ytPlayerRef.current &&
      isYtReadyRef.current &&
      typeof ytPlayerRef.current.seekTo === 'function'
    ) {
      try {
        ytPlayerRef.current.seekTo(seekTarget, true);
        onSeekHandled?.();
      } catch (e) {}
    }
  }, [seekTarget, isSuno, sunoPlayerMode, onSeekHandled]);

  const sunoVideoSrc =
    'videoUrl' in track && track.videoUrl
      ? track.videoUrl
      : `https://cdn1.suno.ai/${track.id}.mp4`;
  const sunoSongUrl =
    'sunoUrl' in track && track.sunoUrl
      ? track.sunoUrl
      : `https://suno.com/song/${track.id}`;
  const sunoEmbedBase =
    'embedUrl' in track && track.embedUrl
      ? track.embedUrl
      : `https://suno.com/embed/${track.id}`;
  const sunoEmbedSrc = `${sunoEmbedBase}${isPlaying ? (sunoEmbedBase.includes('?') ? '&' : '?') + 'autoplay=1' : ''}`;

  const handleDownloadMp4 = async () => {
    if (isDownloadingMp4) return;
    setIsDownloadingMp4(true);
    setDownloadFallbackUrl(null);
    const result = await downloadSunoMp4({
      id: track.id,
      title: track.title,
      videoUrl: sunoVideoSrc,
      sunoUrl: sunoSongUrl,
    });
    setIsDownloadingMp4(false);
    if (result.status !== 'downloaded') {
      setDownloadFallbackUrl(result.sunoUrl);
    }
  };

  const sunoMaxWidth =
    size === 'sm'
      ? 'max-w-[270px]'
      : size === 'md'
      ? 'max-w-[320px]'
      : 'max-w-[370px]';

  return (
    <div
      className={`relative w-full ${
        isSuno ? `aspect-[9/16] ${sunoMaxWidth} mx-auto` : 'aspect-video'
      } rounded-2xl overflow-hidden border border-white/20 bg-black shadow-2xl group transition-all duration-300 flex flex-col`}
    >
      {isSuno ? (
        /* Suno AI Stage Player: keeps both Embed Audio & Old 9:16 Video MP4 Player + Download */
        <div className="relative w-full h-full bg-neutral-950 flex flex-col">
          {/* Compact Top Control Bar for Player Mode & MP4 Download */}
          <div className="px-2.5 py-2 bg-black/90 border-b border-white/10 flex items-center justify-between gap-1.5 z-20 shrink-0">
            <div className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setSunoPlayerMode('embed')}
                className={`px-2 py-1 rounded-md flex items-center gap-1 transition-all ${
                  sunoPlayerMode === 'embed'
                    ? 'bg-cyan-500 text-black shadow-sm'
                    : 'text-white/70 hover:text-white'
                }`}
                title="Play Suno Audio Embed"
              >
                <Disc3 className="w-3 h-3" />
                <span>Embed</span>
              </button>
              <button
                type="button"
                onClick={() => setSunoPlayerMode('video')}
                className={`px-2 py-1 rounded-md flex items-center gap-1 transition-all ${
                  sunoPlayerMode === 'video'
                    ? 'bg-cyan-500 text-black shadow-sm'
                    : 'text-white/70 hover:text-white'
                }`}
                title="Use 9:16 Video Player"
              >
                <Video className="w-3 h-3" />
                <span>9:16 Video</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadMp4}
              disabled={isDownloadingMp4}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-white/15 text-[10px] font-bold flex items-center gap-1 transition-all disabled:opacity-60"
              title="Download MP4 Video"
            >
              {isDownloadingMp4 ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Download className="w-3 h-3" />
              )}
              <span>MP4</span>
            </button>
          </div>

          <div className="relative flex-1 w-full bg-black overflow-hidden">
            {sunoPlayerMode === 'embed' ? (
              <iframe
                key={`suno-embed-${track.id}-${isPlaying ? 'play' : 'idle'}`}
                src={encodeURI(sunoEmbedSrc)}
                title={`Suno Player - ${track.title}`}
                className="w-full h-full border-0 bg-neutral-950"
                allow="autoplay; encrypted-media; clipboard-write; fullscreen"
                allowFullScreen
              />
            ) : (
              <SunoVideoPlayer
                track={track}
                isPlaying={isPlaying}
                onPlay={() => onPlay(track)}
                onPause={onPause}
                onEnded={onEnded}
                onTimeUpdate={(curr, dur) => onTimeUpdateRef.current?.(curr, dur)}
                volume={volume}
                isMuted={isMuted}
                seekTarget={seekTarget}
                onSeekHandled={onSeekHandled}
                compact={size === 'sm'}
              />
            )}

            {downloadFallbackUrl && (
              <div className="absolute inset-x-2 bottom-2 p-2.5 rounded-xl bg-black/95 border border-cyan-500/40 text-[11px] text-white shadow-xl z-30 flex flex-col gap-1.5">
                <p className="text-white/80 leading-snug">
                  Suno protects direct MP4 CDN downloads unless signed in on Suno.
                </p>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={downloadFallbackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-md bg-cyan-500 text-black font-bold inline-flex items-center gap-1 hover:bg-cyan-400"
                  >
                    <span>Download on Suno</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setDownloadFallbackUrl(null)}
                    className="text-white/50 hover:text-white text-[10px] px-1.5 py-0.5"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* YouTube Music Video Player powered by YouTube IFrame API */
        <div className="relative w-full h-full bg-black">
          <div
            ref={ytContainerRef}
            className="w-full h-full absolute inset-0 bg-black"
          />

          {/* Top Video Indicator Badge */}
          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-cyan-300 font-bold pointer-events-none flex items-center gap-1 z-10">
            <Tv className="w-3 h-3 text-cyan-400" />
            <span>HD Music Video</span>
          </div>
        </div>
      )}
    </div>
  );
};
