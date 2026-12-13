export interface WorkerFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface R2ObjectLike {
  body: BodyInit | null;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}

export interface WorkerEnv {
  ASSETS: WorkerFetcher;
  /** R2 bucket holding third-party SFX samples (never committed to git). Optional in dev/tests. */
  SFX?: { get(key: string): Promise<R2ObjectLike | null> };
}

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export type SupportedLocale = 'vi' | 'en' | 'ja';
export type LocaleSource = 'query' | 'cookie' | 'geo' | 'accept-language' | 'default';

export interface ResolvedGeo {
  lang: SupportedLocale;
  country: string;
  source: LocaleSource;
}

const VALID_LOCALES = new Set<SupportedLocale>(['vi', 'en', 'ja']);
const LANG_COOKIE_NAME = 'atelier_lang';

function parseSupportedLocale(raw: string | null | undefined): SupportedLocale | null {
  if (!raw) return null;
  const norm = raw.trim().toLowerCase().slice(0, 2);
  return VALID_LOCALES.has(norm as SupportedLocale) ? (norm as SupportedLocale) : null;
}

function readCookieLocale(cookieHeader: string | null): SupportedLocale | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    if (part.slice(0, eq).trim() === LANG_COOKIE_NAME) {
      return parseSupportedLocale(decodeURIComponent(part.slice(eq + 1).trim()));
    }
  }
  return null;
}

function parseAcceptLanguage(header: string | null): SupportedLocale | null {
  if (!header) return null;
  for (const token of header.split(',')) {
    const tag = token.split(';')[0]?.trim().toLowerCase();
    if (!tag) continue;
    const primary = tag.split('-')[0];
    const parsed = parseSupportedLocale(primary);
    if (parsed) return parsed;
  }
  return null;
}

function normalizeCountry(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || code === 'XX' || code === 'T1') return '';
  return code;
}

function countryToLocale(country: string): SupportedLocale | null {
  if (!country) return null;
  if (country === 'VN') return 'vi';
  if (country === 'JP') return 'ja';
  return 'en';
}

export function resolveLocaleFromRequest(request: Request): ResolvedGeo {
  const url = new URL(request.url);
  const cfCountry = normalizeCountry(
    (request as Request & { cf?: { country?: unknown } }).cf?.country ?? request.headers.get('CF-IPCountry'),
  );

  const queryLang = parseSupportedLocale(url.searchParams.get('lang'));
  if (queryLang) {
    return { lang: queryLang, country: cfCountry, source: 'query' };
  }

  const cookieLang = readCookieLocale(request.headers.get('Cookie'));
  if (cookieLang) {
    return { lang: cookieLang, country: cfCountry, source: 'cookie' };
  }

  const geoLang = countryToLocale(cfCountry);
  if (geoLang) {
    return { lang: geoLang, country: cfCountry, source: 'geo' };
  }

  const acceptLang = parseAcceptLanguage(request.headers.get('Accept-Language'));
  if (acceptLang) {
    return { lang: acceptLang, country: '', source: 'accept-language' };
  }

  return { lang: 'vi', country: '', source: 'default' };
}

export function injectLocaleIntoHtml(html: string, geo: ResolvedGeo): string {
  const updatedHtmlTag = html.replace(/<html\b[^>]*>/i, (tag) => {
    const cleaned = tag
      .replace(/\s+(?:lang|data-lang|data-geo-country|data-geo-source)="[^"]*"/gi, '')
      .replace(/>$/, '');
    return `${cleaned} lang="${geo.lang}" data-lang="${geo.lang}" data-geo-country="${geo.country}" data-geo-source="${geo.source}">`;
  });
  const metaTag = `<meta name="atelier-geo" content="${geo.lang}:${geo.country}:${geo.source}">`;
  if (/<\/head>/i.test(updatedHtmlTag)) {
    return updatedHtmlTag.replace(/<\/head>/i, `${metaTag}</head>`);
  }
  return updatedHtmlTag;
}

const CANONICAL_ORIGIN = 'https://minhthuan.dev';
const KEYPAD_ORIGIN = 'https://ateliermizumi.github.io';
const KEYPAD_PREFIX = '/atelier-keypad';
const LEGACY_SW_PATHS = new Set(['/sw.min.js', '/sw.js']);

const SELF_DESTRUCT_SW_SCRIPT = `self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        client.navigate(client.url);
      }
    })(),
  );
});
`;

function copyProxyHeaders(src: Headers): Headers {
  const out = new Headers();
  for (const name of ['Accept', 'Range', 'If-None-Match', 'If-Modified-Since']) {
    const v = src.get(name);
    if (v !== null) out.set(name, v);
  }
  return out;
}

function rewriteKeypadLocation(location: string): string {
  return location.replace(
    /^https?:\/\/(?:ateliermizumi\.github\.io|blog\.minhthuan\.dev)(?=\/atelier-keypad(?:\/|$|\?|#))/i,
    CANONICAL_ORIGIN,
  );
}

/**
 * Route apex `minhthuan.dev`, `www.minhthuan.dev`, and legacy `blog.minhthuan.dev/*`.
 * Serves a self-destructing SW for legacy Chirpy `/sw.min.js` & `/sw.js`, redirects
 * all other `blog.minhthuan.dev/*` traffic to `https://minhthuan.dev/*`, and
 * reverse-proxies `/atelier-keypad/*` from `https://ateliermizumi.github.io`.
 */
export async function handleRequest(
  request: Request,
  env: WorkerEnv,
  originFetch: FetchLike = fetch,
): Promise<Response> {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();

  if (host === 'www.minhthuan.dev') {
    return Response.redirect(`${CANONICAL_ORIGIN}${url.pathname}${url.search}`, 301);
  }

  if (host === 'blog.minhthuan.dev') {
    if (LEGACY_SW_PATHS.has(url.pathname)) {
      return new Response(SELF_DESTRUCT_SW_SCRIPT, {
        status: 200,
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      });
    }
    return Response.redirect(`${CANONICAL_ORIGIN}${url.pathname}${url.search}`, 301);
  }

  if (url.pathname === KEYPAD_PREFIX) {
    return Response.redirect(`${CANONICAL_ORIGIN}${KEYPAD_PREFIX}/${url.search}`, 301);
  }

  if (url.pathname.startsWith(`${KEYPAD_PREFIX}/`)) {
    const targetUrl = `${KEYPAD_ORIGIN}${url.pathname}${url.search}`;
    const proxyReq = new Request(targetUrl, {
      method: request.method,
      headers: copyProxyHeaders(request.headers),
    });
    const upstream = await originFetch(proxyReq, { redirect: 'manual' });
    const headers = new Headers(upstream.headers);
    const loc = headers.get('Location');
    if (loc) {
      headers.set('Location', rewriteKeypadLocation(loc));
    }
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  }

  if (env.SFX && url.pathname.startsWith('/sfx/p3r/')) {
    if (!/^\/sfx\/p3r\/[A-Za-z0-9_.-]+\.ogg$/.test(url.pathname) || url.pathname.includes('..')) {
      return new Response('Not found', { status: 404 });
    }
    const obj = await env.SFX.get(url.pathname.slice(1));
    if (!obj) return new Response('Not found', { status: 404 });
    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set('ETag', obj.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers });
  }

  if (url.pathname === '/api/geo') {
    const geo = resolveLocaleFromRequest(request);
    return new Response(JSON.stringify(geo), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        Vary: 'Cookie, Accept-Language',
      },
    });
  }

  const assetRes = await env.ASSETS.fetch(request);
  const contentType = (assetRes.headers.get('Content-Type') ?? '').toLowerCase();
  if (assetRes.status === 200 && contentType.includes('text/html')) {
    const geo = resolveLocaleFromRequest(request);
    const rewritten = injectLocaleIntoHtml(await assetRes.text(), geo);
    const headers = new Headers(assetRes.headers);
    headers.set('Cache-Control', 'private, no-cache');
    headers.set('Vary', 'Cookie, Accept-Language');
    headers.delete('Content-Length');
    headers.delete('ETag');
    return new Response(rewritten, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  }

  return assetRes;
}

export default {
  fetch(request: Request, env: WorkerEnv): Promise<Response> {
    return handleRequest(request, env);
  },
};
