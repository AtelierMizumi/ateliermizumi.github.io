export type PlayerSource = 'spotify' | 'youtube';
export interface PlayerLink {
  source: PlayerSource;
  embedUrl: string;
}

const SPOTIFY_KINDS = new Set(['album', 'playlist', 'track', 'artist', 'show', 'episode']);
const SPOTIFY_ID = /^[A-Za-z0-9]{10,30}$/;
const YT_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YT_LIST_ID = /^[A-Za-z0-9_-]{8,64}$/;
const YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);
const YT_EMBED = 'https://www.youtube-nocookie.com/embed/';

function spotifyEmbed(kind: string, id: string): PlayerLink | null {
  if (!SPOTIFY_KINDS.has(kind) || !SPOTIFY_ID.test(id)) return null;
  return { source: 'spotify', embedUrl: `https://open.spotify.com/embed/${kind}/${id}?theme=0` };
}

/** Turn a pasted Spotify / YouTube / YouTube Music link into a safe embed URL, or null if it is anything else. */
export function parsePlayerLink(raw: string): PlayerLink | null {
  const text = raw.trim();
  const uri = /^spotify:(\w+):([A-Za-z0-9]+)$/.exec(text);
  if (uri) return spotifyEmbed(uri[1], uri[2]);

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;

  if (url.hostname === 'open.spotify.com') {
    const parts = url.pathname.split('/').filter(Boolean).filter((p) => !p.startsWith('intl-'));
    return parts.length >= 2 ? spotifyEmbed(parts[0], parts[1]) : null;
  }

  const list = url.searchParams.get('list');
  const validList = list && YT_LIST_ID.test(list) ? list : null;
  let video: string | null = null;
  if (url.hostname === 'youtu.be') {
    video = url.pathname.slice(1);
  } else if (YT_HOSTS.has(url.hostname)) {
    video = url.searchParams.get('v');
    if (!video && url.pathname === '/playlist' && validList) {
      return { source: 'youtube', embedUrl: `${YT_EMBED}videoseries?list=${validList}` };
    }
  } else {
    return null;
  }
  if (!video || !YT_VIDEO_ID.test(video)) return null;
  return {
    source: 'youtube',
    embedUrl: `${YT_EMBED}${video}${validList ? `?list=${validList}` : ''}`,
  };
}
