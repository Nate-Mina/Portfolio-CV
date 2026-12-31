import { ActivePage, TrackSource } from '../types';

export interface ParsedDeepLink {
  trackId: string | null;
  source: TrackSource | null;
  tab: ActivePage | null;
  startSeconds: number | null;
}

const VALID_SOURCES: TrackSource[] = ['youtube', 'suno', 'suno-unedited'];
const VALID_TABS: ActivePage[] = ['youtube', 'suno', 'suno-unedited', 'socials', 'favorites', 'recent'];

export function buildTrackDeepLink(trackId: string, source: TrackSource, startSeconds?: number): string {
  if (typeof window === 'undefined') {
    return `?track=${encodeURIComponent(trackId)}&source=${encodeURIComponent(source)}`;
  }
  const url = new URL(window.location.href);
  url.searchParams.set('track', trackId);
  url.searchParams.set('source', source);
  if (url.searchParams.get('tab') !== 'music') {
    url.searchParams.delete('tab');
  }
  url.searchParams.delete('subtab');
  if (startSeconds && startSeconds > 5) {
    url.searchParams.set('t', String(Math.floor(startSeconds)));
  } else {
    url.searchParams.delete('t');
  }
  return url.toString();
}

export function buildTabDeepLink(tab: ActivePage): string {
  if (typeof window === 'undefined') {
    return `?subtab=${encodeURIComponent(tab)}`;
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('track');
  url.searchParams.delete('source');
  url.searchParams.delete('t');
  if (url.searchParams.get('tab') === 'music' || url.hash === '#music') {
    url.searchParams.set('subtab', tab);
  } else {
    url.searchParams.set('tab', tab);
  }
  return url.toString();
}

export function parseCurrentDeepLink(): ParsedDeepLink {
  if (typeof window === 'undefined') {
    return { trackId: null, source: null, tab: null, startSeconds: null };
  }
  const params = new URLSearchParams(window.location.search);
  const trackId = params.get('track');
  const rawSource = params.get('source') as TrackSource | null;
  const rawTab = (params.get('subtab') || params.get('tab')) as ActivePage | null;
  const rawT = params.get('t');

  const source = rawSource && VALID_SOURCES.includes(rawSource) ? rawSource : null;
  const tab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : null;
  const parsedT = rawT ? parseInt(rawT, 10) : NaN;
  const startSeconds = Number.isFinite(parsedT) && parsedT >= 0 ? parsedT : null;

  return { trackId, source, tab, startSeconds };
}

export function updateBrowserUrlForTrack(trackId: string, source: TrackSource): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('track', trackId);
    url.searchParams.set('source', source);
    if (url.searchParams.get('tab') !== 'music') {
      url.searchParams.delete('tab');
    }
    url.searchParams.delete('subtab');
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore restricted iframe history environments
  }
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const ok = document.execCommand('copy');
    textArea.remove();
    return ok;
  } catch {
    return false;
  }
}
