export function readPreference(key) {
  try {
    return localStorage.getItem(`midnight:${key}`);
  } catch {
    return null;
  }
}

export function savePreference(key, value) {
  try {
    localStorage.setItem(`midnight:${key}`, value);
  } catch {
    // Private browsing or blocked storage still allows changes for this document.
  }
}

export function bindEffects() {
  const sound = document.querySelector('[data-sound]');
  const ambient = document.querySelector('[data-ambient]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let cues = readPreference('sound') === 'true';
  let stopped = readPreference('ambient') === 'paused';
  let context;

  function update() {
    const still = motion.matches || stopped;
    document.body.dataset.ambient = still ? 'off' : 'on';
    sound.setAttribute('aria-pressed', String(cues));
    ambient.setAttribute('aria-pressed', String(still));
    ambient.textContent = stopped ? 'Bật hiệu ứng nền' : 'Dừng hiệu ứng nền';
    ambient.disabled = motion.matches;
    document.dispatchEvent(new Event('listening:effects'));
  }

  async function cue(frequency = 470) {
    if (!cues) return;
    try {
      context ??= new AudioContext();
      await context.resume();
      if (!cues) return;
      const tone = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;
      tone.frequency.setValueAtTime(frequency, now);
      tone.frequency.exponentialRampToValueAtTime(frequency * .72, now + .07);
      gain.gain.setValueAtTime(.035, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + .08);
      tone.connect(gain).connect(context.destination);
      tone.start(now);
      tone.stop(now + .09);
    } catch {
      // Music remains controlled by the independent HTML audio element.
    }
  }

  sound.hidden = false;
  ambient.hidden = false;
  sound.addEventListener('click', () => {
    cues = !cues;
    savePreference('sound', cues);
    update();
    void cue();
  });
  ambient.addEventListener('click', () => {
    stopped = !stopped;
    savePreference('ambient', stopped ? 'paused' : 'on');
    update();
  });
  document.addEventListener('click', event => {
    if (event.target.closest?.('a[data-route], [data-filter], [data-preview]')) void cue();
  });
  motion.addEventListener('change', update);
  update();
}
