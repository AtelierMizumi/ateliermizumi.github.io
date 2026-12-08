export function bindPlayer(audio, dock) {
  const play = dock.querySelector('[data-play]');
  const label = dock.querySelector('[data-play-label]');
  const icon = dock.querySelector('[data-play-icon]');
  const collapse = dock.querySelector('[data-collapse]');
  const status = dock.querySelector('[data-player-status]');
  let failed = false;
  let starting = false;
  let compact = false;

  function update() {
    const playing = !failed && !audio.paused;
    dock.dataset.playing = String(playing);
    label.textContent = failed ? 'Thử phát lại Nocturne' : playing ? 'Tạm dừng Nocturne' : 'Nghe Nocturne';
    icon.textContent = failed ? '↻' : playing ? 'Ⅱ' : '▶';
    status.hidden = !failed;
    status.textContent = failed ? 'Không phát được nhạc.' : '';
    dock.dispatchEvent(new CustomEvent('listening:transport', { detail: { playing } }));
  }

  audio.volume = .35;
  play.hidden = false;
  collapse.hidden = false;
  play.addEventListener('click', async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (starting) return;
    starting = true;
    if (failed) {
      failed = false;
      audio.load();
    }
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError' || audio.error) failed = true;
    } finally {
      starting = false;
      update();
    }
  });

  collapse.addEventListener('click', () => {
    compact = !compact;
    dock.toggleAttribute('data-compact', compact);
    collapse.setAttribute('aria-expanded', String(!compact));
    collapse.setAttribute('aria-label', compact ? 'Hiện nhân vật' : 'Thu gọn nhân vật');
    collapse.textContent = compact ? '+' : '−';
  });

  audio.addEventListener('error', () => {
    failed = true;
    update();
  });
  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, update);

  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--dock-height', `${dock.offsetHeight}px`);
  }).observe(dock);
  update();
}
