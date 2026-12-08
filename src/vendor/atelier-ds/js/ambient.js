// Ambient character render, the Persona-3-Reload way, as a post-process on any rendered figure
// (Live2D via PIXI today, a three.js / VRM render target later). DESIGN.md §3.6a.
//   1. gradient map: smoothed luminance + light from the surface -> five flat tones of the scene palette
//   2. XDoG-style lines: pixels darker than their neighbourhood become the darkest tone (eyes, lashes, contours)
//   3. caustic shimmer drifting over the darker tones, optional rim tint near the silhouette
//   4. a hard cast shadow: the silhouette in one flat color, offset down-right, drawn behind
// Pure helpers are exported for tests; createPixiAmbient() wires them to PIXI v6 filters.

/** Tuned by the author on 2026-11-18 over the hub menu. */
export const AMBIENT_DEFAULTS = Object.freeze({
  t1: 0.21, t2: 0.34, t3: 0.49, t4: 0.56,   // tone thresholds, darkest -> lightest
  light: 0.33,                               // surface light: brighter toward the top
  lineLo: 0, lineHi: 0.2, lineHL: 1,         // line threshold band; lines fade above lineHL brightness
  rim: 0, rimR: 7,                           // rim tint strength and radius (px)
  caus: 1,                                   // caustic shimmer strength
  shadow: 0.026, shadowOp: 0.9,              // shadow offset (fraction of the short side) and opacity
  scale: 1.3, ax: 0.44, ay: 0, tilt: 7,      // framing: figure height / viewport, face anchor (0..1), degrees
});

/** Five tones, darkest -> lightest. `menu` uses DS core colors (navy, deep, sea, cyan, paper). */
export const PALETTES = Object.freeze({
  menu: ['#061A6E', '#0A2BB0', '#1D7BFF', '#62E6FF', '#F7FBFF'],
  cover: ['#05060F', '#3A3D47', '#8A8F9C', '#D9DDE6', '#FFFFFF'],
});

const rgb = (hex) => new Float32Array([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));

/** Uniform values for AMBIENT_FRAG. `size` is the render target in CSS px plus its resolution. */
export function ambientUniforms(cfg, palette, { width, height, resolution = 1 }, extra = {}) {
  if (!Array.isArray(palette) || palette.length !== 5) throw new Error('palette needs exactly five colors');
  return {
    c0: rgb(palette[0]), c1: rgb(palette[1]), c2: rgb(palette[2]), c3: rgb(palette[3]), c4: rgb(palette[4]),
    th: new Float32Array([cfg.t1, cfg.t2, cfg.t3, cfg.t4]),
    light: cfg.light,
    lineP: new Float32Array([cfg.lineLo, cfg.lineHi, cfg.lineHL]),
    rimP: new Float32Array([cfg.rim, cfg.rimR]),
    caus: cfg.caus,
    time: 0,
    texel: new Float32Array([1 / (width * resolution), 1 / (height * resolution)]),
    spot: extra.spot ?? 0,
    spotc: rgb(extra.spotColor ?? '#FF2D2D'),
  };
}

/** Hard-shadow offset in px: down-right, y is 0.6 of x. */
export function shadowOffset(amount, width, height) {
  const x = Math.round(Math.min(width, height) * amount);
  return { x, y: Math.round(x * 0.6) };
}

const COMMON = `
precision mediump float;
varying vec2 vTextureCoord; uniform sampler2D uSampler; uniform vec2 texel;
float lum(vec2 uv){ vec4 c=texture2D(uSampler,uv); float a=c.a; vec3 rgb=a>0.001?c.rgb/a:vec3(0.); return dot(rgb,vec3(.299,.587,.114)); }
float solid(float a){ return smoothstep(.42,.58,a); }
`;

export const AMBIENT_FRAG = COMMON + `
uniform vec3 c0,c1,c2,c3,c4; uniform vec4 th; uniform float light; uniform float spot; uniform vec3 spotc;
uniform vec3 lineP; uniform vec2 rimP; uniform float time; uniform float caus;
vec3 band(float L){
  float w=.018; vec3 c=c0;
  c=mix(c,c1,smoothstep(th.x-w,th.x+w,L)); c=mix(c,c2,smoothstep(th.y-w,th.y+w,L));
  c=mix(c,c3,smoothstep(th.z-w,th.z+w,L)); c=mix(c,c4,smoothstep(th.w-w,th.w+w,L));
  return c;
}
float ring(vec2 uv, vec2 r){
  return (lum(uv)*2.+lum(uv+vec2(r.x,0.))+lum(uv-vec2(r.x,0.))+lum(uv+vec2(0.,r.y))+lum(uv-vec2(0.,r.y))
         +lum(uv+r*.7)+lum(uv-r*.7)+lum(uv+vec2(r.x,-r.y)*.7)+lum(uv+vec2(-r.x,r.y)*.7))/10.;
}
void main(){
  vec4 src=texture2D(uSampler,vTextureCoord); float a=solid(src.a);
  if(a<0.01){ gl_FragColor=vec4(0.); return; }
  float Lc=lum(vTextureCoord), Ls=ring(vTextureCoord,texel*2.0), Lw=ring(vTextureCoord,texel*6.0);
  float L=clamp(mix(Lw,Ls,.35)+light*(0.5-vTextureCoord.y),0.,1.);
  vec3 col=band(L);
  float line=smoothstep(lineP.x,lineP.y,Ls-Lc)*(1.-smoothstep(lineP.z,lineP.z+.2,Lw));
  col=mix(col,c0,line);
  vec2 rr=texel*rimP.y; float m=1.;
  m=min(m,texture2D(uSampler,vTextureCoord+vec2(rr.x,0.)).a); m=min(m,texture2D(uSampler,vTextureCoord-vec2(rr.x,0.)).a);
  m=min(m,texture2D(uSampler,vTextureCoord+vec2(0.,rr.y)).a); m=min(m,texture2D(uSampler,vTextureCoord-vec2(0.,rr.y)).a);
  m=min(m,texture2D(uSampler,vTextureCoord+rr*.7).a); m=min(m,texture2D(uSampler,vTextureCoord-rr*.7).a);
  col=mix(col,c3,(1.-solid(m))*(1.-line)*rimP.x*(1.-smoothstep(.5,.8,L)));
  vec2 u=vTextureCoord*vec2(9.,6.);
  float w1=sin(u.x*3.1+time*.7+sin(u.y*2.3+time*.5)*1.6)+sin(u.y*2.7-time*.6+sin(u.x*1.9)*1.2);
  col=mix(col,c3,smoothstep(1.55,1.75,w1)*caus*(1.-smoothstep(.45,.7,L))*(1.-line));
  vec3 s=src.rgb/max(src.a,.001);
  col=mix(col,spotc,smoothstep(.25,.45,s.r-max(s.g,s.b))*spot);
  gl_FragColor=vec4(col*a,a);
}`;

export const SHADOW_FRAG = COMMON + `
uniform vec3 sc; uniform float op;
void main(){ float a=solid(texture2D(uSampler,vTextureCoord).a)*op; gl_FragColor=vec4(sc*a,a); }`;

/**
 * PIXI v6 wiring. Render the figure into `renderTexture`, show it twice: shadow sprite then figure sprite.
 * @returns {{ ambient: any, shadow: any, cfg: object, resize(size: {width:number,height:number,resolution?:number}): {x:number,y:number}, tick(seconds:number): void }}
 */
export function createPixiAmbient(PIXI, { mode = 'menu', cfg = {}, shadowColor = '#030A2A', spot = 0 } = {}) {
  const look = { ...AMBIENT_DEFAULTS, ...cfg };
  const palette = PALETTES[mode] || PALETTES.menu;
  const ambient = new PIXI.Filter(undefined, AMBIENT_FRAG, ambientUniforms(look, palette, { width: 1, height: 1 }, { spot }));
  const shadow = new PIXI.Filter(undefined, SHADOW_FRAG, { sc: rgb(shadowColor), op: look.shadowOp, texel: new Float32Array([1, 1]) });
  return {
    ambient, shadow, cfg: look,
    resize(size) {
      Object.assign(ambient.uniforms, ambientUniforms(look, palette, size, { spot }));
      shadow.uniforms.op = look.shadowOp;
      return shadowOffset(look.shadow, size.width, size.height);
    },
    tick(seconds) { ambient.uniforms.time = seconds; },
  };
}
