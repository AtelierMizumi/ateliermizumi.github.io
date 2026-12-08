import { createCharacterScene } from './character-scene.js';

export function bindLab({ portrait = false } = {}) {
  const canvas = document.querySelector('canvas');
  const status = document.querySelector('output');
  const control = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const route = params.get('shot');
  const paletteId = params.get('palette') ?? 'tide';
  let controller;
  let customTone;
  const scene = createCharacterScene(canvas, { preserve: portrait });

  function render() {
    const shot = route ?? (portrait ? 'article' : control('shot').value.toLowerCase());
    scene.present({
      route: shot, paletteId, tone: customTone,
      phase: Number(params.get('phase') ?? 0),
      playing: params.get('pose') !== 'rest', tintOnly: params.get('water') === 'off',
    });
    document.querySelector('h1').textContent = shot[0].toUpperCase() + shot.slice(1);
  }

  async function select() {
    const avatar = (params.get('avatar') ?? control('avatar').value).toLowerCase();
    controller?.abort();
    const request = controller = new AbortController();
    status.textContent = 'Đang tải…';
    try {
      render();
      await scene.load(avatar, request.signal);
      if (request.signal.aborted) return;
      status.textContent = avatar;
      canvas.dataset.ready = 'true';
    } catch (error) {
      if (!request.signal.aborted) status.textContent = String(error);
    }
  }

  function resize() {
    scene.resize(canvas.clientWidth, canvas.clientHeight);
  }
  new ResizeObserver(resize).observe(canvas);
  control('avatar').addEventListener('change', select);
  control('shot').addEventListener('change', render);
  control('tone').addEventListener('input', event => {
    customTone = event.target.value;
    render();
  });
  resize();
  select();
}
