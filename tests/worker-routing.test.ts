import { describe, it, expect, vi } from 'vitest';
import {
  handleRequest,
  injectLocaleIntoHtml,
  resolveLocaleFromRequest,
  type WorkerEnv,
} from '../worker/index';

function makeEnv(assetText = 'asset-ok'): { env: WorkerEnv; assetFetch: ReturnType<typeof vi.fn> } {
  const assetFetch = vi.fn(async () => new Response(assetText, { status: 200 }));
  return { env: { ASSETS: { fetch: assetFetch } }, assetFetch };
}

describe('Cloudflare Worker routing (minhthuan.dev + blog.minhthuan.dev)', () => {
  it('redirects www.minhthuan.dev/* to https://minhthuan.dev/* with 301 preserving path and query', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(new Request('https://www.minhthuan.dev/projects/?a=1'), env);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://minhthuan.dev/projects/?a=1');
  });

  it('serves a self-destructing Service Worker at blog.minhthuan.dev/sw.min.js and /sw.js', async () => {
    for (const path of ['/sw.min.js', '/sw.js']) {
      const { env, assetFetch } = makeEnv();
      const originFetch = vi.fn();
      const res = await handleRequest(new Request(`https://blog.minhthuan.dev${path}`), env, originFetch);
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('application/javascript; charset=utf-8');
      expect(res.headers.get('Cache-Control')).toBe('no-store, no-cache, must-revalidate, max-age=0');
      const body = await res.text();
      expect(body).toContain('self.skipWaiting()');
      expect(body).toContain('caches.keys()');
      expect(body).toContain('self.registration.unregister()');
      expect(body).toContain('client.navigate(client.url)');
      expect(originFetch).not.toHaveBeenCalled();
      expect(assetFetch).not.toHaveBeenCalled();
    }
  });

  it('redirects blog.minhthuan.dev/atelier-keypad/?lang=ja to https://minhthuan.dev/atelier-keypad/?lang=ja with 301', async () => {
    const { env, assetFetch } = makeEnv();
    const originFetch = vi.fn();
    const res = await handleRequest(new Request('https://blog.minhthuan.dev/atelier-keypad/?lang=ja'), env, originFetch);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://minhthuan.dev/atelier-keypad/?lang=ja');
    expect(originFetch).not.toHaveBeenCalled();
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it('redirects blog.minhthuan.dev/atelier-keypad (no trailing slash) to https://minhthuan.dev/atelier-keypad with 301', async () => {
    const { env, assetFetch } = makeEnv();
    const originFetch = vi.fn();
    const res = await handleRequest(new Request('https://blog.minhthuan.dev/atelier-keypad'), env, originFetch);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://minhthuan.dev/atelier-keypad');
    expect(originFetch).not.toHaveBeenCalled();
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it('redirects non-keypad blog.minhthuan.dev/* paths to https://minhthuan.dev/* with 301', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(
      new Request('https://blog.minhthuan.dev/posts/atelier6k-chiec-keypad-dau-tien/?ref=1'),
      env,
    );
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://minhthuan.dev/posts/atelier6k-chiec-keypad-dau-tien/?ref=1');
  });

  it('redirects https://minhthuan.dev/atelier-keypad to /atelier-keypad/ with 301', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(new Request('https://minhthuan.dev/atelier-keypad?lang=ja'), env);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://minhthuan.dev/atelier-keypad/?lang=ja');
  });

  it('reverse-proxies https://minhthuan.dev/atelier-keypad/* to GitHub Pages origin and rewrites Location headers', async () => {
    const { env, assetFetch } = makeEnv();
    const originFetch = vi.fn(async (_req: Request, init?: RequestInit) => {
      expect(init?.redirect).toBe('manual');
      return new Response('showcase', {
        status: 200,
        headers: { Location: 'http://ateliermizumi.github.io/atelier-keypad/sub/' },
      });
    });

    const req = new Request('https://minhthuan.dev/atelier-keypad/?lang=ja', {
      headers: { Accept: 'text/html' },
    });
    const res = await handleRequest(req, env, originFetch);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('showcase');
    expect(res.headers.get('Location')).toBe('https://minhthuan.dev/atelier-keypad/sub/');
    const calledReq = originFetch.mock.calls[0][0] as Request;
    expect(calledReq.url).toBe('https://ateliermizumi.github.io/atelier-keypad/?lang=ja');
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it('serves static Astro assets via env.ASSETS for normal minhthuan.dev routes', async () => {
    const { env, assetFetch } = makeEnv('projects-html');
    const req = new Request('https://minhthuan.dev/projects/');
    const res = await handleRequest(req, env);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('projects-html');
    expect(assetFetch).toHaveBeenCalledWith(req);
  });

  it('resolves locale from Cloudflare cf.country, Accept-Language, cookie, and query precedence', () => {
    const withCf = (url: string, country?: string, headers?: Record<string, string>) => {
      const req = new Request(url, { headers });
      if (country !== undefined) {
        (req as Request & { cf?: { country?: string } }).cf = { country };
      }
      return req;
    };

    expect(resolveLocaleFromRequest(withCf('https://minhthuan.dev/', 'VN'))).toEqual({
      lang: 'vi',
      country: 'VN',
      source: 'geo',
    });
    expect(resolveLocaleFromRequest(withCf('https://minhthuan.dev/', 'JP'))).toEqual({
      lang: 'ja',
      country: 'JP',
      source: 'geo',
    });
    expect(resolveLocaleFromRequest(withCf('https://minhthuan.dev/', 'US'))).toEqual({
      lang: 'en',
      country: 'US',
      source: 'geo',
    });
    expect(
      resolveLocaleFromRequest(withCf('https://minhthuan.dev/', undefined, { 'Accept-Language': 'ja-JP,ja;q=0.9,en;q=0.8' })),
    ).toEqual({
      lang: 'ja',
      country: '',
      source: 'accept-language',
    });
    expect(
      resolveLocaleFromRequest(withCf('https://minhthuan.dev/', undefined, { 'Accept-Language': 'vi-VN,vi;q=0.9' })),
    ).toEqual({
      lang: 'vi',
      country: '',
      source: 'accept-language',
    });
    expect(
      resolveLocaleFromRequest(withCf('https://minhthuan.dev/', 'US', { Cookie: 'foo=1; atelier_lang=ja' })),
    ).toEqual({
      lang: 'ja',
      country: 'US',
      source: 'cookie',
    });
    expect(
      resolveLocaleFromRequest(withCf('https://minhthuan.dev/?lang=en', 'VN', { Cookie: 'atelier_lang=ja' })),
    ).toEqual({
      lang: 'en',
      country: 'VN',
      source: 'query',
    });
  });

  it('serves /api/geo with resolved locale JSON and no-store caching', async () => {
    const { env, assetFetch } = makeEnv();
    const req = new Request('https://minhthuan.dev/api/geo');
    (req as Request & { cf?: { country?: string } }).cf = { country: 'JP' };
    const res = await handleRequest(req, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('Vary')).toBe('Cookie, Accept-Language');
    expect(await res.json()).toEqual({ lang: 'ja', country: 'JP', source: 'geo' });
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it('injects locale attributes and atelier-geo meta into HTML responses while leaving JS assets untouched', async () => {
    const htmlEnv: WorkerEnv = {
      ASSETS: {
        fetch: vi.fn(async (req: Request) => {
          const url = new URL(req.url);
          if (url.pathname.endsWith('.js')) {
            return new Response('console.log("hi");', {
              status: 200,
              headers: { 'Content-Type': 'application/javascript; charset=utf-8' },
            });
          }
          return new Response('<!doctype html><html lang="vi"><head><title>Test</title></head><body>ok</body></html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8', ETag: '"abc"' },
          });
        }),
      },
    };

    const htmlReq = new Request('https://minhthuan.dev/');
    (htmlReq as Request & { cf?: { country?: string } }).cf = { country: 'JP' };
    const htmlRes = await handleRequest(htmlReq, htmlEnv);
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers.get('Cache-Control')).toBe('private, no-cache');
    expect(htmlRes.headers.get('Vary')).toBe('Cookie, Accept-Language');
    expect(htmlRes.headers.get('ETag')).toBeNull();
    const body = await htmlRes.text();
    expect(body).toContain('<html lang="ja" data-lang="ja" data-geo-country="JP" data-geo-source="geo">');
    expect(body).toContain('<meta name="atelier-geo" content="ja:JP:geo">');

    const jsRes = await handleRequest(new Request('https://minhthuan.dev/_astro/app.js'), htmlEnv);
    expect(jsRes.status).toBe(200);
    expect(await jsRes.text()).toBe('console.log("hi");');

    expect(injectLocaleIntoHtml('<html lang="vi"><head></head></html>', { lang: 'en', country: 'US', source: 'geo' })).toBe(
      '<html lang="en" data-lang="en" data-geo-country="US" data-geo-source="geo"><head><meta name="atelier-geo" content="en:US:geo"></head></html>',
    );
  });
});
