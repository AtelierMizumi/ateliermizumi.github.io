// The P3R menu water as plain WebGL, ported from the hero prototype (three.js) so the home needs no engine.
//   bgRT (1/3 res)      pause frame -> warp -> 5-step gradient map -> light-blue tint
//   causticRT (1/3 res) R = caustic 1 (surface band + drips + bubbles), G = caustic 2 (glint), stepped at 6 Hz
//   both blurred (sigma 1.4), then the full-resolution stack: bg + caustics (additive) + dark gradient + light gradient (additive)
import { COLORS, rgb, steppedTime } from './waterstack';
import { placeholderRoomCanvas } from './room';
import { isReducedMotion } from './layout-config';
import { t } from '../lib/i18n';
import { getActiveLocale } from './i18n-runtime';

const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 vUv;\n';
const NOISE = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p*=2.03;a*=.5;}return s/.9375;}
float cellF1(vec2 p){vec2 i=floor(p),f=fract(p);float d=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(hash(i+g),hash(i+g+17.3));d=min(d,length(g+o-f));}return clamp(d,0.,1.);}`;

const FS_BG = HEAD + `uniform sampler2D src;uniform float t;uniform vec3 tint,s0,s1,s2,s3,s4;
void main(){const float amp=.02;
  vec2 uv=vec2(amp)+vUv*(1.-2.*amp)+vec2(0.,sin(vUv.x/.08+t*.5))*amp;
  vec3 c=texture2D(src,uv).rgb;float l=dot(c,vec3(.299,.587,.114));
  vec3 m=s0;if(l>=.31)m=s1;if(l>=.48)m=s2;if(l>=.77)m=s3;if(l>=.81)m=s4;
  gl_FragColor=vec4(mix(m,tint,.82),1.);}`;

const FS_CAUSTIC = HEAD + `uniform float t,aspect,beat;` + NOISE + `
float edgeOf(float u){return .68+.05*sin(6.1*u+1.2)+.025*sin(15.7*u);}
float mask1(vec2 uv){float e=edgeOf(uv.x);if(uv.y>=e)return 1.;float r=smoothstep(e-.12,e,uv.y);return r*r;}
float mask2(vec2 uv){vec2 c=vec2(1.-432./1920.,1.-240./1080.),r=vec2(256./1920.,256./1080.);float d=length((uv-c)/r);if(d>=1.)return 0.;
  float streak=.6+.4*sin(uv.y*90.+sin(uv.x*7.)*3.);return (1.-smoothstep(.55,1.,d))*(1.+(streak-1.)*smoothstep(.2,.9,d));}
float bubbleMask(float v){float y=1.-v;if(y<.278)return mix(.39,0.,y/.278);if(y<.763)return 0.;return mix(0.,.25,(y-.763)/.237);}
void main(){float ts=floor(t*6.+1e-4)/6.;vec2 p=vec2(vUv.x*aspect,vUv.y);
  // Opposing dual-layer UV warp inspired by MM_UI_Camp_Wave (+beat subtle swell)
  vec2 warp=vec2(sin(p.y*3.2+ts*1.1),cos(p.x*2.8-ts*0.9))*vec2(0.014,0.030)*(1.+beat*.65);
  float a1=cellF1((p+warp)*2.4+vec2(0.,-.07*ts)*4.),a2=cellF1((p-warp)*2.4*vec2(2.,8.)*.5+.5+vec2(0.,.1*ts)*4.);
  float pat=step(.79-beat*.04,mask1(vUv)-abs(a1-a2));
  float bub=fbm(p*vec2(1.6,.9)*9.+.5+vec2(0.,.13*ts)*4.);
  float c1=clamp(step(.79,bub-pat-bubbleMask(vUv.y))*step(vUv.y,.97)+step(.21,pat-bub),0.,1.)*step(.15,vUv.y);
  float b1=fbm(p*3.+vec2(0.,-.1*ts)*3.),b2=fbm(p*3.*vec2(1.,2.)+.5+vec2(0.,.25*ts)*3.);
  float c2=step(.48,mask2(vUv)-abs(b1-b2));
  gl_FragColor=vec4(c1,c2,0.,1.);}`;

const FS_BLUR = HEAD + `uniform sampler2D src;uniform vec2 dir;
void main(){float w0=.2849,w1=.2232,w2=.1066,w3=.0277;vec4 s=texture2D(src,vUv)*w0;
  s+=(texture2D(src,vUv+dir)+texture2D(src,vUv-dir))*w1;s+=(texture2D(src,vUv+2.*dir)+texture2D(src,vUv-2.*dir))*w2;s+=(texture2D(src,vUv+3.*dir)+texture2D(src,vUv-3.*dir))*w3;gl_FragColor=s;}`;

const FS_STACK = HEAD + `uniform sampler2D bg,caus;uniform vec3 c1col,c2col,dk0,dk1,dk2,lt;
void main(){vec3 col=texture2D(bg,vUv).rgb;vec2 c=texture2D(caus,vUv).rg;
  col+=c.r*c1col*.25+c.g*c2col*.47;
  float v=vUv.y;vec4 dk=v<.075?mix(vec4(dk0,1.),vec4(dk1,.78),v/.075):mix(vec4(dk1,.78),vec4(dk2,0.),(v-.075)/.925);
  col=mix(col,dk.rgb,dk.a);col+=lt*.39*clamp((v-.47)/.53,0.,1.);
  gl_FragColor=vec4(min(col,1.),1.);}`;

type Source = TexImageSource;
declare global { interface Window { __waterCount?: number; __water?: Water; } }
export interface Water {
  renderAt(t: number): void; setSource(s: Source): void; setPaused(p: boolean): void;
  setBeatEnergy?(beat: number): void; setQuality?(quality: 'high' | 'eco'): void;
  rebindControls?(opts: { pauseButton?: HTMLButtonElement | null; debug?: HTMLElement | null }): void;
  readonly paused: boolean; destroy(): void;
  /** test hooks: render at t, then read the final pixel / the blurred caustic channels at a fraction of the canvas (x from the left, y from the BOTTOM) */
  debug: { pixel(t: number, x: number, y: number): [number, number, number]; caustic(t: number, x: number, y: number): [number, number]; causticGrid(t: number): { w: number; h: number; r: Uint8Array; g: Uint8Array }; size(): [number, number]; frameMs(): number };
}

export function createWater(canvas: HTMLCanvasElement, opts: { pauseButton?: HTMLButtonElement | null; debug?: HTMLElement | null } = {}): Water | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const mql0 = matchMedia('(prefers-reduced-motion: reduce)');
  if (mql0.matches) { /* runtime listener below handles live toggles */ }
  const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  const program = (fs: string) => { const p = gl.createProgram()!; gl.attachShader(p, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
  const progs = { bg: program(FS_BG), caustic: program(FS_CAUSTIC), blur: program(FS_BLUR), stack: program(FS_STACK) };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uni = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const setColor = (p: WebGLProgram, n: string, hex: string) => gl.uniform3fv(uni(p, n), rgb(hex));
  gl.useProgram(progs.bg); setColor(progs.bg, 'tint', COLORS.tint);
  ['#060A2B', '#0C124C', '#1B38F0', '#3351FF', '#FCFEFE'].forEach((h, i) => setColor(progs.bg, 's' + i, h));
  gl.useProgram(progs.stack); setColor(progs.stack, 'c1col', COLORS.c1); setColor(progs.stack, 'c2col', COLORS.c2);
  setColor(progs.stack, 'dk0', COLORS.dk0); setColor(progs.stack, 'dk1', COLORS.dk1); setColor(progs.stack, 'dk2', COLORS.dk2); setColor(progs.stack, 'lt', COLORS.lt);

  const tex = () => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k as number, v as number); return t; };
  const src = tex(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const setSource = (s: Source) => { gl.bindTexture(gl.TEXTURE_2D, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); };
  setSource(placeholderRoomCanvas());

  type RT = { tex: WebGLTexture; fb: WebGLFramebuffer };
  let third = [8, 8], rts: Record<'bg' | 'caus' | 'bgBlur' | 'causBlur' | 'tmp', RT>;
  let beatEnergy = 0, quality: 'high' | 'eco' = 'high';
  const makeRT = (): RT => { const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, third[0], third[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { tex: t, fb }; };
  const freeRTs = () => { if (rts) Object.values(rts).forEach((r) => { gl.deleteTexture(r.tex); gl.deleteFramebuffer(r.fb); }); };
  const size = () => {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(quality === 'eco' ? 1.0 : 1.5, devicePixelRatio || 1);
    canvas.width = Math.max(2, Math.round(box.width * dpr)); canvas.height = Math.max(2, Math.round(box.height * dpr));
    third = [Math.ceil(canvas.width / 3), Math.ceil(canvas.height / 3)];
    freeRTs(); rts = { bg: makeRT(), caus: makeRT(), bgBlur: makeRT(), causBlur: makeRT(), tmp: makeRT() };
    lastStep = -1;
  };

  const pass = (p: WebGLProgram, target: RT | null, w: number, h: number, bind: Record<string, WebGLTexture>) => {
    gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null); gl.viewport(0, 0, w, h);
    Object.entries(bind).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(uni(p, n), i); });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const blur = (from: RT, to: RT) => {
    gl.useProgram(progs.blur);
    gl.uniform2f(uni(progs.blur, 'dir'), 1 / third[0], 0); pass(progs.blur, rts.tmp, third[0], third[1], { src: from.tex });
    gl.uniform2f(uni(progs.blur, 'dir'), 0, 1 / third[1]); pass(progs.blur, to, third[0], third[1], { src: rts.tmp.tex });
  };
  let lastStep = -1;
  const renderAt = (t: number) => {
    gl.useProgram(progs.bg); gl.uniform1f(uni(progs.bg, 't'), t); pass(progs.bg, rts.bg, third[0], third[1], { src });
    const step = quality === 'eco' ? Math.floor(t * 3 + 1e-4) : steppedTime(t);
    if (step !== lastStep) {                                                                                   // the caustics change six times per second (3 Hz in eco)
      lastStep = step; gl.useProgram(progs.caustic); gl.uniform1f(uni(progs.caustic, 't'), t); gl.uniform1f(uni(progs.caustic, 'aspect'), canvas.width / canvas.height);
      gl.uniform1f(uni(progs.caustic, 'beat'), beatEnergy);
      pass(progs.caustic, rts.caus, third[0], third[1], {}); blur(rts.caus, rts.causBlur);
    }
    blur(rts.bg, rts.bgBlur);
    pass(progs.stack, null, canvas.width, canvas.height, { bg: rts.bgBlur.tex, caus: rts.causBlur.tex });
  };

  size(); window.__waterCount = (window.__waterCount ?? 0) + 1;
  const mql = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = isReducedMotion(undefined, mql.matches);
  let paused = false, onScreen = true, raf = 0, t0 = performance.now(), pausedAt = 3, ms = 0, frames = 0, acc = 0;
  try { paused = localStorage.getItem('water-paused') === '1'; } catch { /* storage blocked */ }
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }); io.observe(canvas);
  let btn: HTMLButtonElement | null = null;
  let debugEl: HTMLElement | null = opts.debug ?? null;
  const syncPauseBtn = () => {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(paused));
    const sp = btn.querySelector('span');
    if (sp) sp.textContent = t(getActiveLocale(), paused ? 'home.btn.waterResume' : 'home.btn.waterPause');
  };
  const setPaused = (p: boolean) => {
    paused = p; try { localStorage.setItem('water-paused', p ? '1' : '0'); } catch { /* storage blocked */ }
    syncPauseBtn();
    if (p) pausedAt = (performance.now() - t0) / 1000;
    window.dispatchEvent(new CustomEvent('atelier:stage-pause', { detail: { paused: p } }));
  };
  const onBtnClick = () => setPaused(!paused);
  const rebindControls = (nextOpts: { pauseButton?: HTMLButtonElement | null; debug?: HTMLElement | null } = {}, renderIfNeeded = true) => {
    if (btn) btn.removeEventListener('click', onBtnClick);
    btn = nextOpts.pauseButton ?? null;
    debugEl = nextOpts.debug ?? null;
    if (btn) {
      btn.addEventListener('click', onBtnClick);
      btn.hidden = reduce;
      syncPauseBtn();
    }
    const box = canvas.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      const dpr = Math.min(quality === 'eco' ? 1.0 : 1.5, devicePixelRatio || 1);
      const nextW = Math.max(2, Math.round(box.width * dpr));
      const nextH = Math.max(2, Math.round(box.height * dpr));
      if (nextW !== canvas.width || nextH !== canvas.height) size();
    }
    if (renderIfNeeded && document.documentElement.dataset.makotoActive !== '1') {
      renderAt(paused || reduce ? pausedAt : (performance.now() - t0) / 1000);
    }
  };
  rebindControls(opts, false);
  setPaused(paused);
  const onResize = () => { size(); renderAt(paused || reduce ? pausedAt : (performance.now() - t0) / 1000); };
  addEventListener('resize', onResize);
  const frame = (now: number) => {
    const inVt = Boolean((window as any).__vtPending) || document.documentElement.hasAttribute('data-vt');
    const makotoOwnsBackdrop = document.documentElement.dataset.makotoActive === '1';
    if (!document.hidden && onScreen && !paused && !reduce && !inVt && !makotoOwnsBackdrop) {
      const a = performance.now(); renderAt((now - t0) / 1000); if (debugEl) gl.finish?.();
      acc += performance.now() - a; if (++frames === 30) { ms = acc / frames; acc = 0; frames = 0; if (debugEl) debugEl.textContent = `water ${ms.toFixed(2)} ms/frame CPU-side · ${canvas.width}×${canvas.height}`; }
    }
    if (!reduce) raf = requestAnimationFrame(frame);
  };
  const onReduceChange = () => {
    reduce = isReducedMotion(undefined, mql.matches);
    if (btn) btn.hidden = reduce;
    if (reduce) {
      cancelAnimationFrame(raf);
      raf = 0;
      pausedAt = (performance.now() - t0) / 1000;
      renderAt(pausedAt);
    } else if (!raf) {
      raf = requestAnimationFrame(frame);
    }
  };
  mql.addEventListener?.('change', onReduceChange);
  addEventListener('atelier:config-change', onReduceChange);
  window.addEventListener('atelier:lang-change', syncPauseBtn);
  renderAt(3);                                                                                                 // first frame at once: the page snapshot of a view transition must never be flat
  if (!reduce) raf = requestAnimationFrame(frame);
  const readPx = (x: number, y: number, fb: WebGLFramebuffer | null, w: number, h: number) => { const px = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readPixels(Math.min(w - 1, Math.floor(x * w)), Math.min(h - 1, Math.floor(y * h)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };

  const water: Water = {
    renderAt, setSource, setPaused, get paused() { return paused; },
    setBeatEnergy(beat: number) { beatEnergy = Math.max(0, Math.min(1, Number.isFinite(beat) ? beat : 0)); },
    setQuality(nextQuality: 'high' | 'eco') {
      if (nextQuality !== quality) {
        quality = nextQuality;
        size();
        renderAt(paused || reduce ? pausedAt : (performance.now() - t0) / 1000);
      }
    },
    rebindControls(nextOpts: { pauseButton?: HTMLButtonElement | null; debug?: HTMLElement | null }) { rebindControls(nextOpts, true); },
    destroy() { cancelAnimationFrame(raf); if (btn) btn.removeEventListener('click', onBtnClick); mql.removeEventListener?.('change', onReduceChange); removeEventListener('atelier:config-change', onReduceChange); window.removeEventListener('atelier:lang-change', syncPauseBtn); removeEventListener('resize', onResize); io.disconnect(); freeRTs(); Object.values(progs).forEach((p) => gl.deleteProgram(p)); gl.getExtension('WEBGL_lose_context')?.loseContext(); window.__waterCount = (window.__waterCount ?? 1) - 1; if (window.__water === water) window.__water = undefined; },
    debug: {
      pixel: (t, x, y) => { renderAt(t); const p = readPx(x, y, null, canvas.width, canvas.height); return [p[0], p[1], p[2]]; },
      caustic: (t, x, y) => { renderAt(t); const p = readPx(x, y, rts.causBlur.fb, third[0], third[1]); return [p[0] / 255, p[1] / 255]; },
      causticGrid: (t) => { renderAt(t); const [w, h] = third; const px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, rts.causBlur.fb); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const r = new Uint8Array(w * h), g = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { r[i] = px[i * 4]; g[i] = px[i * 4 + 1]; } return { w, h, r, g }; },
      size: () => [canvas.width, canvas.height], frameMs: () => ms,
    },
  };
  window.__water = water;
  return water;
}
