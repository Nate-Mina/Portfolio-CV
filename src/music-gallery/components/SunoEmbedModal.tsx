import React, { useState, useEffect } from 'react';
import { SunoPlaylistInfo, SunoTrack } from '../types';
import { SUNO_PLAYLIST_INFO } from '../data/sunoData';
import { X, ExternalLink, Video, Disc3, Sparkles, Download, Loader2 } from 'lucide-react';
import { downloadSunoMp4 } from '../utils/downloadSunoMp4';
import { SunoVideoPlayer } from './SunoVideoPlayer';

interface SunoEmbedModalProps {
  track: SunoTrack | null;
  onClose: () => void;
  isDarkMode: boolean;
  playlistInfo?: SunoPlaylistInfo;
}

export const SunoEmbedModal: React.FC<SunoEmbedModalProps> = ({
  track,
  onClose,
  isDarkMode,
  playlistInfo = SUNO_PLAYLIST_INFO,
}) => {
  const [activeTab, setActiveTab] = useState<'embed' | 'video'>('embed');
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [isDownloadingMp4, setIsDownloadingMp4] = useState(false);
  const [downloadFallbackUrl, setDownloadFallbackUrl] = useState<string | null>(null);

  useEffect(() => {
    setDownloadFallbackUrl(null);
    setVideoPlaying(true);
  }, [track?.id]);

  if (!track) return null;

  const baseEmbed = track.embedUrl || `https://suno.com/embed/${track.id}`;
  const embedSrc = `${baseEmbed}${baseEmbed.includes('?') ? '&' : '?'}autoplay=1`;

  const handleDownloadMp4 = async () => {
    if (isDownloadingMp4) return;
    setIsDownloadingMp4(true);
    setDownloadFallbackUrl(null);
    const result = await downloadSunoMp4({
      id: track.id,
      title: track.title,
      videoUrl: track.videoUrl,
      sunoUrl: track.sunoUrl,
    });
    setIsDownloadingMp4(false);
    if (result.status !== 'downloaded') {
      setDownloadFallbackUrl(result.sunoUrl);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md transition-all"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-sm sm:max-w-[420px] flex flex-col rounded-2xl shadow-2xl border overflow-hidden max-h-[95vh] ${
          isDarkMode ? 'bg-neutral-950 border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div
          className={`p-3.5 border-b flex items-center justify-between gap-2 ${
            isDarkMode ? 'border-white/10 bg-white/5' : 'border-neutral-200 bg-neutral-50'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg overflow-hidden border border-white/10 flex-shrink-0">
              <img src={track.image} alt={track.title} className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm truncate tracking-tight">{track.title}</h3>
              <p className="text-[11px] text-cyan-400 font-mono truncate">{track.artist}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* View Mode Toggle */}
            <div
              className={`flex items-center p-0.5 rounded-lg border text-[11px] font-semibold ${
                isDarkMode ? 'bg-black/50 border-white/10' : 'bg-neutral-100 border-neutral-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveTab('embed')}
                className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 ${
                  activeTab === 'embed'
                    ? 'bg-cyan-500 text-black font-bold shadow-sm'
                    : isDarkMode
                    ? 'text-white/70 hover:text-white'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                <Disc3 className="w-3 h-3" />
                <span>Embed</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('video')}
                className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 ${
                  activeTab === 'video'
                    ? 'bg-cyan-500 text-black font-bold shadow-sm'
                    : isDarkMode
                    ? 'text-white/70 hover:text-white'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                <Video className="w-3 h-3" />
                <span>Video</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadMp4}
              disabled={isDownloadingMp4}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors disabled:opacity-60 ${
                isDarkMode
                  ? 'bg-white/5 border-white/10 hover:bg-cyan-500 hover:text-black text-cyan-300'
                  : 'bg-white border-neutral-300 hover:bg-cyan-500 hover:text-black text-cyan-700'
              }`}
              title="Download MP4"
            >
              {isDownloadingMp4 ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>MP4</span>
            </button>

            <a
              href={track.sunoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors ${
                isDarkMode
                  ? 'bg-white/5 border-white/10 hover:text-cyan-400 hover:border-cyan-400/40 text-white/80'
                  : 'bg-white border-neutral-300 hover:text-cyan-600 text-neutral-700'
              }`}
              title="Open song on Suno"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className={`p-1.5 rounded-lg transition-colors ${
                isDarkMode ? 'hover:bg-white/10 text-white/70' : 'hover:bg-neutral-200 text-neutral-600'
              }`}
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Area (9:16 Ratio) */}
        <div className="relative w-full aspect-[9/16] max-h-[72vh] bg-neutral-950 flex items-center justify-center overflow-hidden">
          {activeTab === 'embed' ? (
            <iframe
              key={`suno-modal-embed-${track.id}`}
              src={encodeURI(embedSrc)}
              title={`Suno Embed - ${track.title}`}
              className="w-full h-full border-0"
              allow="autoplay; encrypted-media; clipboard-write; fullscreen"
              allowFullScreen
            />
          ) : (
            <SunoVideoPlayer
              track={track}
              isPlaying={videoPlaying}
              onPlay={() => setVideoPlaying(true)}
              onPause={() => setVideoPlaying(false)}
            />
          )}

          {downloadFallbackUrl && (
            <div className="absolute inset-x-3 bottom-3 p-3 rounded-xl bg-black/95 border border-cyan-500/40 text-xs text-white shadow-xl z-20 flex flex-col gap-2">
              <p className="text-white/85 leading-snug">
                Suno requires an active Suno login to download the protected MP4 file directly.
              </p>
              <div className="flex items-center justify-between gap-2">
                <a
                  href={downloadFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 text-black font-bold inline-flex items-center gap-1.5 hover:bg-cyan-400"
                >
                  <span>Open on Suno to Download MP4</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setDownloadFallbackUrl(null)}
                  className="text-white/60 hover:text-white text-xs px-2 py-1"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className={`p-3.5 border-t flex items-center justify-between text-xs ${
            isDarkMode ? 'border-white/10 bg-white/5 text-white/60' : 'border-neutral-200 bg-neutral-50 text-neutral-600'
          }`}
        >
          <div className="flex items-center gap-2 text-[11px]">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>Interactive player hosted by Suno.ai</span>
          </div>

          <a
            href={playlistInfo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-cyan-400 underline underline-offset-2 flex items-center gap-1 font-mono text-[11px]"
          >
            <span>{playlistInfo.name} Playlist</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
