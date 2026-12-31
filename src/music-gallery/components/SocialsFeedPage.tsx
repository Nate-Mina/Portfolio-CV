import React, { useEffect, useRef, useState } from 'react';
import { Disc, ExternalLink, Loader2, Rss, Sparkles } from 'lucide-react';
import { SocialSubscribeBanner } from './SocialSubscribeBanner';

interface SocialsFeedPageProps {
  isDarkMode: boolean;
  onSwitchToYouTube?: () => void;
  onSwitchToSuno?: () => void;
}

declare global {
  interface Window {
    iFrameSetup?: (iframe: HTMLIFrameElement) => void;
    IframeBridge?: {
      iFrameSetup?: (iframe: HTMLIFrameElement) => void;
      iFrameTeardown?: (iframe: HTMLIFrameElement) => void;
    };
  }
}

const MIRROR_APP_SCRIPT_URL =
  'https://cdn.jsdelivr.net/npm/@mirrorapp/iframe-bridge@latest/dist/index.umd.js';
const SOCIALS_FEED_EMBED_URL =
  'https://app.mirror-app.com/feed-socialmix/b574ac1a-40a2-4aaf-98a3-195cf24bf4a5/preview';

export const SocialsFeedPage: React.FC<SocialsFeedPageProps> = ({
  isDarkMode,
  onSwitchToYouTube,
  onSwitchToSuno,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const runBridgeSetup = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const setupFn = window.iFrameSetup || window.IframeBridge?.iFrameSetup;
      if (typeof setupFn === 'function') {
        setupFn(iframe);
      }
    } catch {
      // ignore cross-origin bridge notice
    }
  };

  useEffect(() => {
    // Ensure @mirrorapp/iframe-bridge is loaded even if external head script arrived late
    const existingScript = document.querySelector(
      `script[src="${MIRROR_APP_SCRIPT_URL}"]`
    ) as HTMLScriptElement | null;

    if (window.iFrameSetup || window.IframeBridge?.iFrameSetup) {
      runBridgeSetup();
    } else if (existingScript) {
      existingScript.addEventListener('load', runBridgeSetup);
    } else {
      const script = document.createElement('script');
      script.src = MIRROR_APP_SCRIPT_URL;
      script.async = true;
      script.onload = runBridgeSetup;
      document.head.appendChild(script);
    }

    return () => {
      const iframe = iframeRef.current;
      if (iframe && typeof window.IframeBridge?.iFrameTeardown === 'function') {
        try {
          window.IframeBridge.iFrameTeardown(iframe);
        } catch {
          // ignore
        }
      }
      if (existingScript) {
        existingScript.removeEventListener('load', runBridgeSetup);
      }
    };
  }, []);

  return (
    <div className="w-full flex flex-col">
      {/* Socials Feed Hero Header */}
      <section
        id="socials-feed-hero"
        className={`relative overflow-hidden rounded-3xl border mb-7 p-6 sm:p-8 transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-neutral-900/90 via-black to-neutral-950 border-white/10 shadow-2xl'
            : 'bg-gradient-to-br from-cyan-50/80 via-white to-pink-50/70 border-neutral-200 shadow-lg'
        }`}
      >
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-pink-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wider uppercase bg-cyan-400/15 text-cyan-400 border border-cyan-400/30 flex items-center gap-1.5">
                <Rss className="w-3.5 h-3.5" />
                <span>Live Social Mix</span>
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-mono border ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 text-white/70'
                    : 'bg-neutral-100 border-neutral-300 text-neutral-700'
                }`}
              >
                @DomInNATEly
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              DomInNATEly Socials Feed
            </h1>
            <p
              className={`mt-2 text-sm max-w-2xl leading-relaxed ${
                isDarkMode ? 'text-white/70' : 'text-neutral-600'
              }`}
            >
              Stay tuned to live posts, clips, and updates across DomInNATEly&apos;s connected social channels without interrupting playback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={SOCIALS_FEED_EMBED_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-4 py-2.5 rounded-full border text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                isDarkMode
                  ? 'bg-white/5 border-white/10 text-white/85 hover:text-cyan-400 hover:border-cyan-400/40'
                  : 'bg-white border-neutral-300 text-neutral-800 hover:bg-neutral-100'
              }`}
            >
              <span>Open Feed</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>

            {onSwitchToYouTube && (
              <button
                type="button"
                onClick={onSwitchToYouTube}
                className={`px-4 py-2.5 rounded-full border text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 text-red-400 hover:bg-white/10'
                    : 'bg-neutral-100 border-neutral-300 text-red-700 hover:bg-neutral-200'
                }`}
              >
                <Disc className="w-4 h-4 text-red-500" />
                <span>YouTube</span>
              </button>
            )}

            {onSwitchToSuno && (
              <button
                type="button"
                onClick={onSwitchToSuno}
                className={`px-4 py-2.5 rounded-full border text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 text-cyan-400 hover:bg-white/10'
                    : 'bg-neutral-100 border-neutral-300 text-cyan-700 hover:bg-neutral-200'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Suno Hits</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <SocialSubscribeBanner isDarkMode={isDarkMode} />

      {/* MirrorApp SocialMix Embed Container */}
      <section
        id="socials-feed-embed-card"
        className={`relative w-full rounded-3xl border overflow-hidden transition-colors ${
          isDarkMode
            ? 'bg-neutral-950/90 border-white/10 shadow-2xl'
            : 'bg-white border-neutral-200 shadow-lg'
        }`}
      >
        {!isLoaded && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
            <span className="text-xs font-mono uppercase tracking-wider opacity-60">
              Loading Socials Feed...
            </span>
          </div>
        )}

        <iframe
          ref={iframeRef}
          id="mirrorapp-socials-feed-iframe"
          src={SOCIALS_FEED_EMBED_URL}
          title="DomInNATEly Socials Feed"
          scrolling="no"
          onLoad={() => {
            setIsLoaded(true);
            runBridgeSetup();
          }}
          className={`w-full border-0 overflow-hidden transition-opacity duration-300 ${
            isLoaded ? 'min-h-[680px] opacity-100' : 'h-0 opacity-0'
          }`}
        />
      </section>
    </div>
  );
};
