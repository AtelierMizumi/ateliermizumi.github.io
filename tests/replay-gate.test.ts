import { describe, expect, it, vi } from 'vitest';
import { createReplayGate } from '../src/lib/replay-gate';

describe('replay gate', () => {
  it('posts immediately when the stage is ready', () => {
    const post = vi.fn();
    const gate = createReplayGate(post);
    gate.markReady();
    gate.request();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('remembers a request made before ready and posts it once on ready', () => {
    const post = vi.fn();
    const gate = createReplayGate(post);
    gate.request();
    gate.request();
    expect(post).not.toHaveBeenCalled();
    gate.markReady();
    expect(post).toHaveBeenCalledTimes(1);
    gate.markReady();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('does not replay on ready when nothing was requested', () => {
    const post = vi.fn();
    createReplayGate(post).markReady();
    expect(post).not.toHaveBeenCalled();
  });

  it('forgets readiness when the stage is torn down', () => {
    const post = vi.fn();
    const gate = createReplayGate(post);
    gate.markReady();
    gate.reset();
    gate.request();
    expect(post).not.toHaveBeenCalled();
    gate.markReady();
    expect(post).toHaveBeenCalledTimes(1);
  });
});
