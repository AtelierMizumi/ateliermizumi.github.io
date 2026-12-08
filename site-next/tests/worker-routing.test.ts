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

  it('passes through blog.minhthuan.dev/atelier-keypad/?lang=ja directly to GitHub Pages origin without redirect', async () => {
    const { env, assetFetch } = makeEnv();
    const originFetch = vi.fn(async () => new Response('keypad-ok', { status: 200 }));
    const req = new Request('https://blog.minhthuan.dev/atelier-keypad/?lang=ja');
    const res = await handleRequest(req, env, originFetch);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('keypad-ok');
    expect(originFetch).toHaveBeenCalledTimes(1);
    expect(originFetch).toHaveBeenCalledWith(req);
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it('passes through blog.minhthuan.dev/atelier-keypad (no trailing slash) directly to origin', async () => {
    const { env } = makeEnv();
    const originFetch = vi.fn(async () => new Response('', { status: 301, headers: { Location: 'https://blog.minhthuan.dev/atelier-keypad/' } }));
    const req = new Request('https://blog.minhthuan.dev/atelier-keypad');
    const res = await handleRequest(req, env, originFetch);
    expect(res.status).toBe(301);
    expect(originFetch).toHaveBeenCalledWith(req);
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
        headers: { Location: 'http://blog.minhthuan.dev/atelier-keypad/sub/' },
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
    expect(calledReq.url).toBe('https://blog.minhthuan.dev/atelier-keypad/?lang=ja');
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
