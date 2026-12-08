export interface WorkerFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: WorkerFetcher;
}

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

const CANONICAL_ORIGIN = 'https://minhthuan.dev';
const KEYPAD_ORIGIN = 'https://blog.minhthuan.dev';
const KEYPAD_PREFIX = '/atelier-keypad';

function isKeypadPath(pathname: string): boolean {
  return pathname === KEYPAD_PREFIX || pathname.startsWith(`${KEYPAD_PREFIX}/`);
}

function copyProxyHeaders(src: Headers): Headers {
  const out = new Headers();
  for (const name of ['Accept', 'Range', 'If-None-Match', 'If-Modified-Since']) {
    const v = src.get(name);
    if (v !== null) out.set(name, v);
  }
  return out;
}

function rewriteKeypadLocation(location: string): string {
  return location.replace(/^https?:\/\/blog\.minhthuan\.dev(?=\/atelier-keypad(?:\/|$|\?|#))/i, CANONICAL_ORIGIN);
}

/**
 * Route apex `minhthuan.dev`, `www.minhthuan.dev`, and legacy `blog.minhthuan.dev/*`
 * while keeping `/atelier-keypad/*` live on both origins with zero redirect loops.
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
    if (isKeypadPath(url.pathname)) {
      return originFetch(request);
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
