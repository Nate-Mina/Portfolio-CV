export function isSafeGoogleFormUrl(value: string | null | undefined): boolean {
  if (!value) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (
      (url.hostname === 'docs.google.com' && url.pathname.startsWith('/forms/')) ||
      url.hostname === 'forms.gle'
    );
  } catch {
    return false;
  }
}

export function isSafeGithubPagesUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.endsWith('.github.io');
  } catch {
    return false;
  }
}

export function isSafeGithubUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'github.com';
  } catch {
    return false;
  }
}

export function isSafeYouTubeOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      (url.hostname === 'youtube.com' || url.hostname === 'www.youtube.com');
  } catch {
    return false;
  }
}
