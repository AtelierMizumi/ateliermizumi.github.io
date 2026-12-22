/** Holds a "replay the root entry" request until the P3R stage can receive it, then fires it once. */
export function createReplayGate(post: () => void) {
  let ready = false;
  let pending = false;
  return {
    request(): void {
      if (ready) post();
      else pending = true;
    },
    markReady(): void {
      ready = true;
      if (pending) {
        pending = false;
        post();
      }
    },
    reset(): void {
      ready = false;
      pending = false;
    },
  };
}
