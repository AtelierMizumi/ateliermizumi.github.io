/** Next cursor index after moving by `delta`, wrapping around. `-1` means nothing is selected yet. */
export function moveCursor(cur: number, delta: number, count: number): number {
  if (count <= 0) return -1;
  if (cur < 0) return delta < 0 ? count - 1 : 0;
  return (((cur + delta) % count) + count) % count;
}

/** First visible row so that `cur` stays inside a window of `visible` rows. */
export function windowStart(cur: number, start: number, visible: number, count: number): number {
  if (count <= visible) return 0;
  if (cur < start) return cur;
  if (cur >= start + visible) return cur - visible + 1;
  return start;
}
