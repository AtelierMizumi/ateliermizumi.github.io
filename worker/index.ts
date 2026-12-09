export interface WorkerFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: WorkerFetcher;
}

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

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

  return env.ASSETS.fetch(request);
}

export default {
  fetch(request: Request, env: WorkerEnv): Promise<Response> {
    return handleRequest(request, env);
  },
};
