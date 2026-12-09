import { describe, it, expect, vi } from 'vitest';
import { handleRequest, type WorkerEnv } from '../worker/index';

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
});
