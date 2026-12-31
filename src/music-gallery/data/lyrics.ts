import { SUNO_TRACKS, SUNO_UNEDITED_TRACKS } from './sunoData';
import { Track, SunoTrack } from '../types';

const ALL_SUNO_LYRIC_TRACKS: SunoTrack[] = [...SUNO_TRACKS, ...SUNO_UNEDITED_TRACKS];

const findSunoLyrics = (searchKey: string): string => {
  const match = ALL_SUNO_LYRIC_TRACKS.find((st) => {
    if (st.id === searchKey) return true;
    const cleanSearch = searchKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanTitle = st.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    return cleanTitle.includes(cleanSearch) || cleanSearch.includes(cleanTitle);
  });
  return match?.lyrics || '';
};

/**
 * Precise mapping of YouTube Video IDs to the authentic, full multi-verse song lyrics
 * curated in the DomInNATEly Suno AI track collection.
 */
export const YOUTUBE_TO_SUNO_LYRICS: Record<string, string> = {
  // 1. Poison Shot By Shot
  'MPLgPPy9Sjs': findSunoLyrics('Poison Shot By Shot'),

  // 2. I Begged You Don't Betray Me (current & legacy video IDs)
  'SL7xm7bjHWU': findSunoLyrics("Don't Betray me") || findSunoLyrics('I Never Bled Someone the Way You Do'),
  'BCY7C34diZk': findSunoLyrics("Don't Betray me") || findSunoLyrics('I Never Bled Someone the Way You Do'),

  // 3. You Questioned My Motives
  '9qx6tz-NyKY': findSunoLyrics('You questioned my motives') || findSunoLyrics("You'd Rather!"),

  // 4. I Want You Back, But I Hate that I Do
  'Szoqqqy0KkU': findSunoLyrics('I Want You Back, But I hate That I Do!'),

  // 5. I Practiced Being Hurt
  'r6BibuJXzEw': findSunoLyrics('I Practiced being Hurt') || findSunoLyrics('HURT ME'),

  // 6. Super Pessimistic (Guitar Riffs Remix)
  'fBBwdLTJMVE': findSunoLyrics('Super Pessimistic! (Experimental remix)'),

  // 7. Cluster B Storm
  'PZtOJku0f_g': findSunoLyrics('Cluster B Storm'),

  // 8. You Played the Wounded Bird
  'vohyDAV8PpI': findSunoLyrics('You Played The Wounded Bird'),

  // 9. You'd Rather
  'BcCaAPSLgVg': findSunoLyrics("You'd Rather!"),

  // 10. Pessimistic Girl
  'XpnTmJ6WCmw': findSunoLyrics('pessimistic girl') || findSunoLyrics('Pessimistic Bias'),

  // 11. Take the Chance
  'osGORpTfs0I': findSunoLyrics("DON'T MISS IT"),

  // 12. Bittersweet Echos
  'Dgvk00dBQ1Y': findSunoLyrics('The Doubts Between the Seams'),

  // 13. Crazy Can be So much Fun
  '9lmCALdX0f8': findSunoLyrics('Bad Brina knows how to Win'),

  // 14. I Cant Turn It Off
  'nn0P7fly9eU': findSunoLyrics('d9f75453-1a69-49f9-8e86-fcd935b2c39a') || findSunoLyrics("I can't turn it off"),

  // 15. Sweet At First (Extended Jazz remix)
  'lWiccUJSii0': findSunoLyrics('6c442496-4e41-4c18-ad04-1e1bd03ca5c4') || findSunoLyrics('Sweet at first (Extended, Jazz Remix)'),

  // 16. The version of you I keep
  'cI0PTJjXP4Y': findSunoLyrics('221ae9ae-42bb-4464-8d59-e605283b6dd1') || findSunoLyrics('The Version of You I Keep'),

  // 17. The version of you I keep (UNEDITED VOCALS)
  'zgV85WAqeoo': findSunoLyrics('e1856008-5293-45bc-aa8a-cb137d845772') || findSunoLyrics('The Version of You I Keep(UNEDITED VOICE)'),

  // 18. Mental Trojan Horse
  'l_si5SfcgeY': findSunoLyrics('72e636db-8b45-4461-95c1-988bb48c3882') || findSunoLyrics('Mental Trojan'),
};

/**
 * Universal lyrics resolver for both YouTube and Suno tracks.
 * Prioritizes direct lyrics property, then YouTube ID lookup, then smart keyword/title search,
 * and finally featuredLyrics fallback.
 */
export function getTrackLyrics(track: Track | SunoTrack | null | undefined): string {
  if (!track) return '';

  // 1. If track has direct lyrics defined and it's substantial
  if ('lyrics' in track && track.lyrics && track.lyrics.trim().length > 30) {
    return track.lyrics;
  }

  // 2. If it's a YouTube track ID in our explicit dictionary
  if (track.id && YOUTUBE_TO_SUNO_LYRICS[track.id]) {
    return YOUTUBE_TO_SUNO_LYRICS[track.id];
  }

  // 3. Smart Keyword / Title matching in Suno catalogue
  const cleanTitle = (track.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleanTitle) {
    const sunoMatch = ALL_SUNO_LYRIC_TRACKS.find((st) => {
      const cleanSt = st.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      return cleanSt.includes(cleanTitle) || cleanTitle.includes(cleanSt);
    });
    if (sunoMatch && sunoMatch.lyrics) {
      return sunoMatch.lyrics;
    }
  }

  // 4. Fallback to featuredLyrics if available
  if ('featuredLyrics' in track && track.featuredLyrics) {
    return track.featuredLyrics;
  }

  return '';
}
