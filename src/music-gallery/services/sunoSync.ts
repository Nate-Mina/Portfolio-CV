import { SunoPlaylistInfo, SunoTrack } from '../types';
import {
  SUNO_PLAYLIST_INFO,
  SUNO_TRACKS,
  SUNO_UNEDITED_PLAYLIST_INFO,
  SUNO_UNEDITED_TRACKS,
} from '../data/sunoData';

const CACHE_KEY = 'dominnately_suno_sync_v2';

export interface SunoSyncedCatalog {
  hitsInfo: SunoPlaylistInfo;
  hitsTracks: SunoTrack[];
  uneditedInfo: SunoPlaylistInfo;
  uneditedTracks: SunoTrack[];
  lastCheckedAt: number;
}

export interface SunoSyncResult {
  catalog: SunoSyncedCatalog;
  addedHits: number;
  addedUnedited: number;
  totalAdded: number;
  status: 'updated' | 'up-to-date' | 'error';
  message: string;
}

function formatDuration(sec: number): string {
  const s = Math.round(Number(sec) || 0);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function mapClipToSunoTrack(item: any, idx: number, playlistMeta: any): SunoTrack {
  const clip = item?.clip || item;
  const md = clip?.metadata || {};
  const dur = Math.round(Number(md.duration) || 0);
  const rawTags = typeof md.tags === 'string' ? md.tags : '';
  const tags = rawTags
    .split(',')
    .map((t: string) => t.trim())
    .filter(Boolean);
  const audioFromMedia = Array.isArray(clip?.media_urls) && clip.media_urls[0]?.url;
  const audioUrl =
    audioFromMedia ||
    clip?.audio_url ||
    `https://d2lwuy8qc234o3.cloudfront.net/1/clip/${clip.id}.m4a`;
  const videoUrl = clip?.video_url || `https://cdn1.suno.ai/${clip.id}.mp4`;

  return {
    id: clip.id,
    title: clip.title || 'Untitled',
    artist: clip.display_name || playlistMeta?.user_display_name || 'Nate M. AKA  (@DomInNATEly)',
    handle: clip.handle || playlistMeta?.user_handle || 'dominnately',
    index: idx + 1,
    image: clip.image_large_url || clip.image_url || '',
    audioUrl,
    videoUrl,
    embedUrl: `https://suno.com/embed/${clip.id}`,
    sunoUrl: `https://suno.com/song/${clip.id}`,
    duration: dur,
    durationFormatted: formatDuration(dur),
    tags,
    lyrics: md.prompt || '',
  };
}

function mergeTracks(baseTracks: SunoTrack[], incomingTracks: SunoTrack[]): { merged: SunoTrack[]; added: number } {
  const existingIds = new Set(baseTracks.map((t) => t.id));
  let added = 0;

  // Prefer live playlist ordering when we successfully received full tracklist
  if (incomingTracks.length > 0) {
    for (const t of incomingTracks) {
      if (!existingIds.has(t.id)) added++;
    }
    const merged = incomingTracks.map((t, idx) => ({ ...t, index: idx + 1 }));
    return { merged, added };
  }

  return { merged: baseTracks, added: 0 };
}

export function loadCachedSunoCatalog(): SunoSyncedCatalog {
  const fallback: SunoSyncedCatalog = {
    hitsInfo: SUNO_PLAYLIST_INFO,
    hitsTracks: SUNO_TRACKS,
    uneditedInfo: SUNO_UNEDITED_PLAYLIST_INFO,
    uneditedTracks: SUNO_UNEDITED_TRACKS,
    lastCheckedAt: 0,
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SunoSyncedCatalog>;
    const hitsTracks =
      Array.isArray(parsed.hitsTracks) && parsed.hitsTracks.length >= SUNO_TRACKS.length
        ? parsed.hitsTracks
        : SUNO_TRACKS;
    const uneditedTracks =
      Array.isArray(parsed.uneditedTracks) && parsed.uneditedTracks.length >= SUNO_UNEDITED_TRACKS.length
        ? parsed.uneditedTracks
        : SUNO_UNEDITED_TRACKS;
    return {
      hitsInfo: {
        ...(parsed.hitsInfo || SUNO_PLAYLIST_INFO),
        totalTracks: hitsTracks.length,
        totalDurationSeconds: hitsTracks.reduce((a, b) => a + (b.duration || 0), 0),
      },
      hitsTracks,
      uneditedInfo: {
        ...(parsed.uneditedInfo || SUNO_UNEDITED_PLAYLIST_INFO),
        totalTracks: uneditedTracks.length,
        totalDurationSeconds: uneditedTracks.reduce((a, b) => a + (b.duration || 0), 0),
      },
      uneditedTracks,
      lastCheckedAt: typeof parsed.lastCheckedAt === 'number' ? parsed.lastCheckedAt : 0,
    };
  } catch {
    return fallback;
  }
}

async function fetchSunoPlaylist(playlistId: string): Promise<{ info: Partial<SunoPlaylistInfo>; tracks: SunoTrack[] }> {
  let page = 1;
  let meta: any = null;
  const allClips: any[] = [];

  while (page <= 10) {
    const res = await fetch(`https://studio-api.prod.suno.com/api/playlist/${playlistId}/?page=${page}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    if (!meta) meta = data;
    const clips = Array.isArray(data?.playlist_clips) ? data.playlist_clips : [];
    if (clips.length === 0) break;
    allClips.push(...clips);
    if (allClips.length >= (data?.num_total_results || clips.length) || clips.length < 50) {
      break;
    }
    page++;
  }

  const tracks = allClips.map((item, idx) => mapClipToSunoTrack(item, idx, meta));
  return {
    info: {
      id: meta?.id || playlistId,
      name: meta?.name,
      description: meta?.description || '',
      cover: meta?.image_url || tracks[0]?.image || '',
      user_display_name: meta?.user_display_name || 'Nate M. AKA  (@DomInNATEly)',
      user_handle: meta?.user_handle || 'dominnately',
      url: `https://suno.com/playlist/${meta?.id || playlistId}`,
    },
    tracks,
  };
}

export async function checkSunoForNewSongs(current: SunoSyncedCatalog): Promise<SunoSyncResult> {
  try {
    const [hitsResult, uneditedResult] = await Promise.all([
      fetchSunoPlaylist(SUNO_PLAYLIST_INFO.id),
      fetchSunoPlaylist(SUNO_UNEDITED_PLAYLIST_INFO.id),
    ]);

    const hitsMerge = mergeTracks(current.hitsTracks, hitsResult.tracks);
    const uneditedMerge = mergeTracks(current.uneditedTracks, uneditedResult.tracks);

    const updatedCatalog: SunoSyncedCatalog = {
      hitsInfo: {
        ...current.hitsInfo,
        ...hitsResult.info,
        name: hitsResult.info.name || current.hitsInfo.name,
        cover: hitsResult.info.cover || current.hitsInfo.cover,
        totalTracks: hitsMerge.merged.length,
        totalDurationSeconds: hitsMerge.merged.reduce((acc, t) => acc + (t.duration || 0), 0),
      },
      hitsTracks: hitsMerge.merged,
      uneditedInfo: {
        ...current.uneditedInfo,
        ...uneditedResult.info,
        name: uneditedResult.info.name || current.uneditedInfo.name,
        cover: uneditedResult.info.cover || current.uneditedInfo.cover,
        totalTracks: uneditedMerge.merged.length,
        totalDurationSeconds: uneditedMerge.merged.reduce((acc, t) => acc + (t.duration || 0), 0),
      },
      uneditedTracks: uneditedMerge.merged,
      lastCheckedAt: Date.now(),
    };

    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(updatedCatalog));
    } catch {
      // ignore storage quota errors
    }

    const totalAdded = hitsMerge.added + uneditedMerge.added;
    if (totalAdded > 0) {
      return {
        catalog: updatedCatalog,
        addedHits: hitsMerge.added,
        addedUnedited: uneditedMerge.added,
        totalAdded,
        status: 'updated',
        message: `Found ${totalAdded} new ${totalAdded === 1 ? 'song' : 'songs'} on Suno`,
      };
    }

    return {
      catalog: updatedCatalog,
      addedHits: 0,
      addedUnedited: 0,
      totalAdded: 0,
      status: 'up-to-date',
      message: 'Both Suno playlists are up to date',
    };
  } catch {
    return {
      catalog: current,
      addedHits: 0,
      addedUnedited: 0,
      totalAdded: 0,
      status: 'error',
      message: 'Could not reach Suno API from this browser',
    };
  }
}
