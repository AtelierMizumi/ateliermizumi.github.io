import { describe, expect, it, vi } from 'vitest';
import { handleRequest, type WorkerEnv } from '../worker/index';

function env(objects: Record<string, string>) {
  const assetFetch = vi.fn(async () => new Response('asset', { status: 200 }));
  const get = vi.fn(async (key: string) =>
    key in objects ? { body: objects[key], httpEtag: '"e1"', writeHttpMetadata(h: Headers) { h.set('Content-Type', 'audio/ogg'); } } : null,
  );
  return { env: { ASSETS: { fetch: assetFetch }, SFX: { get } } as unknown as WorkerEnv, assetFetch, get };
}

describe('SFX served from R2', () => {
  it('serves /sfx/p3r/* from R2 with immutable caching', async () => {
    const { env: e, assetFetch } = env({ 'sfx/p3r/0001_ok_1.ogg': 'ogg-bytes' });
    const res = await handleRequest(new Request('https://minhthuan.dev/sfx/p3r/0001_ok_1.ogg'), e);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('audio/ogg');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(res.headers.get('ETag')).toBe('"e1"');
    expect(await res.text()).toBe('ogg-bytes');
    expect(assetFetch).not.toHaveBeenCalled();
  });
  it('returns 404 for a missing sample (client falls back to synth)', async () => {
    const { env: e } = env({});
    const res = await handleRequest(new Request('https://minhthuan.dev/sfx/p3r/nope.ogg'), e);
    expect(res.status).toBe(404);
  });
  it('rejects path traversal', async () => {
    const { env: e, get } = env({});
    const res = await handleRequest(new Request('https://minhthuan.dev/sfx/p3r/..%2Fsecret'), e);
    expect(res.status).toBe(404);
    expect(get).not.toHaveBeenCalled();
  });
});
