import { avatars, palettes, resolveShot } from '../shots.js';
import { readPreference, savePreference } from './preferences.js';

const posters = import.meta.glob('./media/avatars/*.webp', {
  eager: true, query: '?url', import: 'default',
});

const variant = new URL(location.href).searchParams.get('player');
const phone = matchMedia('(max-width: 600px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function setPoster(img, key) {
  const url = posters[`./media/avatars/${key}.webp`];
  if (!url || img.getAttribute('src') === url) return;
  img.src = url;
}

async function afterFirstPaint() {
  if (performance.getEntriesByName('first-contentful-paint', 'paint').length) return;
  if (!globalThis.PerformanceObserver?.supportedEntryTypes.includes('paint')) {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    return;
  }
  await new Promise(done => {
    const finish = () => {
      clearTimeout(timer);
      observer.disconnect();
      done();
    };
    const observer = new PerformanceObserver(list => {
      if (list.getEntriesByName('first-contentful-paint').length) finish();
    });
    const timer = setTimeout(finish, 500);
    observer.observe({ type: 'paint', buffered: true });
  });
}

export function bindCompanion(dock) {
  const listener = dock.querySelector('[data-listener]');
  const collapse = dock.querySelector('[data-collapse]');
  let entrance;
  let avatarId = readPreference('avatar');
  let paletteId = readPreference('palette');
  if (!Object.hasOwn(avatars, avatarId)) avatarId = 'twist';
  if (!Object.hasOwn(palettes, paletteId)) paletteId = 'tide';

  let main;
  let stage;
  let canvas;
  let scene;
  let request;
  let sizeObserver;
  let loadedAvatar;
  let failed = false;
  let updateNumber = 0;
  let explicit3D = false;

  const still = () => document.body.dataset.ambient === 'off' || document.hidden;
  const shot = () => main.dataset.view;
  const constrained = () => phone.matches || navigator.connection?.saveData;
  const canRender = () => !reduced.matches && (!constrained() || explicit3D) &&
    resolveShot(shot(), avatars[avatarId], 1).is3D;
  const parts = () => `${avatarId}-${paletteId}`;

  function updateListener() {
    const state = dock.dataset.playing === 'true' ? 'listening' : 'article';
    const portrait = variant === 'portrait' && phone.matches;
    dock.toggleAttribute('data-portrait', portrait);
    setPoster(listener, `${parts()}-${state}${portrait ? '-portrait' : ''}`);
  }

  function stopScene() {
    ++updateNumber;
    request?.controller.abort();
    sizeObserver?.disconnect();
    scene?.dispose();
    canvas?.remove();
    canvas = scene = sizeObserver = request = loadedAvatar = undefined;
    stage?.removeAttribute('data-live');
  }

  function followSize() {
    const target = stage;
    sizeObserver?.disconnect();
    sizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      scene?.resize(width, height);
    });
    sizeObserver.observe(target);
    scene.resize(target.clientWidth, target.clientHeight);
  }

  async function updateStage() {
    if (!stage) return;
    setPoster(stage.querySelector('img'), `${parts()}-${shot()}`);
    if (!canRender() || failed) return;
    const ticket = ++updateNumber;
    if (request && request.avatar !== avatarId) {
      request.controller.abort();
      request = undefined;
    }
    const target = stage;
    const route = shot();
    try {
      if (!scene) {
        await afterFirstPaint();
        if (ticket !== updateNumber) return;
        const { createCharacterScene } = await import('../character-scene.js');
        if (ticket !== updateNumber) return;
        canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        canvas.addEventListener('webglcontextlost', event => {
          if (canvas !== event.target || !scene) return;
          stopScene();
          failed = true;
          stage?.setAttribute('data-fallback', '');
        });
        scene = createCharacterScene(canvas);
      }
      if (canvas.parentElement !== target) {
        target.append(canvas);
        followSize();
      }
      scene.present({ route, paletteId });
      if (loadedAvatar !== avatarId) {
        target.removeAttribute('data-live');
        if (!request) {
          const controller = new AbortController();
          request = { avatar: avatarId, controller, ready: scene.load(avatarId, controller.signal) };
        }
        const loading = request;
        await loading.ready;
        if (ticket !== updateNumber) return;
        loadedAvatar = loading.avatar;
        request = undefined;
      }
      target.setAttribute('data-live', '');
      scene.animate(!still());
    } catch {
      if (ticket !== updateNumber) return;
      stopScene();
      failed = true;
      target.setAttribute('data-fallback', '');
    }
  }

  function updateChoices() {
    main.querySelector('[data-avatar-select]').value = avatarId;
    main.querySelector('[data-palette-select]').value = paletteId;
  }

  function setPresentation() {
    document.body.dataset.palette = paletteId;
    updateListener();
    void updateStage();
  }

  function updateModelControl() {
    const button = main?.querySelector('[data-3d-button]');
    if (!button) return;
    button.hidden = reduced.matches || !constrained();
    button.setAttribute('aria-pressed', String(explicit3D));
    button.textContent = explicit3D ? 'Tắt 3D' : 'Bật 3D';
  }

  function refreshMode() {
    if (!main) return;
    if (!canRender()) stopScene();
    updateModelControl();
    void updateStage();
  }

  function present(next) {
    const nextStage = next.querySelector('[data-stage]');
    const reading = next.dataset.view === 'article';
    const fromPage = Boolean(main);
    entrance?.cancel();
    listener.hidden = !reading;
    collapse.hidden = !reading;
    if (reading) {
      performance.mark('companion:reader-main');
      if (fromPage && !reduced.matches && !dock.hasAttribute('data-compact')) {
        entrance = listener.animate(
          [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 240, easing: 'ease-out' },
        );
        entrance.finished.then(() => {
          performance.mark('companion:reader-companion');
          performance.measure('companion:reader-transition', 'companion:reader-main', 'companion:reader-companion');
        }, () => {});
      }
    }
    stage?.removeAttribute('data-live');
    stage?.removeAttribute('data-fallback');
    main = next;
    if (!nextStage || !canRender()) stopScene();
    stage = nextStage;
    failed = false;

    const settings = main.querySelector('[data-avatar-settings]');
    if (settings) {
      updateChoices();
      if (settings.hidden) {
        settings.hidden = false;
        settings.addEventListener('change', () => {
          avatarId = main.querySelector('[data-avatar-select]').value;
          paletteId = main.querySelector('[data-palette-select]').value;
          savePreference('avatar', avatarId);
          savePreference('palette', paletteId);
          failed = false;
          stage?.removeAttribute('data-fallback');
          setPresentation();
        });
      }
    }
    updateModelControl();
    setPresentation();
  }

  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-3d-button]')) return;
    explicit3D = !explicit3D;
    failed = false;
    stage?.removeAttribute('data-fallback');
    refreshMode();
  });
  dock.addEventListener('listening:transport', updateListener);
  phone.addEventListener('change', () => {
    updateListener();
    refreshMode();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) entrance?.cancel();
    refreshMode();
  });
  navigator.connection?.addEventListener('change', refreshMode);
  document.addEventListener('visibilitychange', () => scene?.animate(!still()));
  document.addEventListener('listening:effects', () => scene?.animate(!still()));
  window.addEventListener('pagehide', event => {
    if (event.persisted) scene?.animate(false);
    else stopScene();
  });
  window.addEventListener('pageshow', () => scene?.animate(!still()));
  return present;
}
