export interface SunoMp4DownloadResult {
  status: 'downloaded' | 'needs_suno_auth' | 'error';
  sunoUrl: string;
  mp4Url: string;
}

export async function downloadSunoMp4(track: {
  id: string;
  title: string;
  videoUrl?: string;
  sunoUrl?: string;
}): Promise<SunoMp4DownloadResult> {
  const mp4Url = track.videoUrl || `https://cdn1.suno.ai/${track.id}.mp4`;
  const sunoUrl = track.sunoUrl || `https://suno.com/song/${track.id}`;
  const safeBaseName =
    (track.title || 'suno-track')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
      .trim() || 'suno-track';

  try {
    const response = await fetch(encodeURI(mp4Url));
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        return { status: 'needs_suno_auth', sunoUrl, mp4Url };
      }
      return { status: 'error', sunoUrl, mp4Url };
    }

    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `${safeBaseName}.mp4`;
    document.body.appendChild(link);
    link.style.display = 'none';
    link.click();
    link.remove();
    setTimeout(() => {
      window.URL.revokeObjectURL(objectUrl);
    }, 1000);

    return { status: 'downloaded', sunoUrl, mp4Url };
  } catch {
    return { status: 'needs_suno_auth', sunoUrl, mp4Url };
  }
}
