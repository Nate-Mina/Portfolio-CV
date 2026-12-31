import { useCallback, useEffect, useState } from 'react';
import { LastSessionState, RecentTrackEntry, TrackSource, makeTrackKey } from '../types';

const FAVORITES_KEY = 'dominnately_favorites_v1';
const RECENT_KEY = 'dominnately_recent_v1';
const SESSION_KEY = 'dominnately_last_session_v1';
const MAX_RECENT = 30;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function useMusicLibrary() {
  const [favoriteKeys, setFavoriteKeys] = useState<string[]>(() =>
    readJson<string[]>(FAVORITES_KEY, [])
  );
  const [recentEntries, setRecentEntries] = useState<RecentTrackEntry[]>(() =>
    readJson<RecentTrackEntry[]>(RECENT_KEY, [])
  );
  const [lastSession, setLastSession] = useState<LastSessionState | null>(() =>
    readJson<LastSessionState | null>(SESSION_KEY, null)
  );

  useEffect(() => {
    writeJson(FAVORITES_KEY, favoriteKeys);
  }, [favoriteKeys]);

  useEffect(() => {
    writeJson(RECENT_KEY, recentEntries);
  }, [recentEntries]);

  useEffect(() => {
    if (lastSession) {
      writeJson(SESSION_KEY, lastSession);
    }
  }, [lastSession]);

  const isFavorite = useCallback(
    (id: string, source: TrackSource) => favoriteKeys.includes(makeTrackKey(id, source)),
    [favoriteKeys]
  );

  const toggleFavorite = useCallback((id: string, source: TrackSource) => {
    const key = makeTrackKey(id, source);
    setFavoriteKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [key, ...prev]
    );
  }, []);

  const recordPlayed = useCallback((id: string, source: TrackSource) => {
    const key = makeTrackKey(id, source);
    const now = Date.now();
    setRecentEntries((prev) => {
      const filtered = prev.filter((item) => item.key !== key);
      return [{ key, id, source, playedAt: now }, ...filtered].slice(0, MAX_RECENT);
    });
    setLastSession((prev) => ({
      id,
      source,
      positionSeconds: prev && prev.id === id && prev.source === source ? prev.positionSeconds : 0,
      updatedAt: now,
    }));
  }, []);

  const updateSessionPosition = useCallback((id: string, source: TrackSource, positionSeconds: number) => {
    if (!Number.isFinite(positionSeconds) || positionSeconds < 0) return;
    setLastSession({
      id,
      source,
      positionSeconds: Math.floor(positionSeconds),
      updatedAt: Date.now(),
    });
  }, []);

  const clearRecent = useCallback(() => {
    setRecentEntries([]);
  }, []);

  const clearFavorites = useCallback(() => {
    setFavoriteKeys([]);
  }, []);

  return {
    favoriteKeys,
    recentEntries,
    lastSession,
    isFavorite,
    toggleFavorite,
    recordPlayed,
    updateSessionPosition,
    clearRecent,
    clearFavorites,
  };
}
