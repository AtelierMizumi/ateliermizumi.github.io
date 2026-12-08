// Modular character shader engine supporting 1-frame uniform profile switching,
// Dual-Normal soft/flat lips, 3-stratum hair without !gl_FrontFacing, and HairDepthShadowPass.

import { ROLE } from '../roles.js';
import { PROFILES } from './profiles.js';

const parseHexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rawColor = (THREE, h) => new THREE.Color().setRGB(...parseHexRgb(h));
const setRawColor = (colorObj, h) => {
  if (!h || !colorObj) return;
  const [r, g, b] = parseHexRgb(h);
  colorObj.setRGB(r, g, b);
};

export const BASE_VERT = /* glsl */`
  #include <common>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  attribute vec3 normalOrig;
  attribute float aHairInner;
  attribute vec4 aFaceMask;
  attribute float aUpperLip;
  varying vec2 vUv0;
  varying vec3 vWN;
  varying vec3 vWNo;
  varying vec3 vWP;
  varying vec3 vVN;
  varying float vHairInner;
  varying vec4 vFaceMask;
  varying float vUpperLip;
  void main(){
    #include <morphinstance_vertex>
    #include <beginnormal_vertex>
    #include <morphnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    vUv0 = uv;
    vWN = normalize(mat3(modelMatrix) * objectNormal);
    vec3 nO = normalOrig;
    #ifdef USE_SKINNING
      nO = (skinMatrix * vec4(nO, 0.)).xyz;
    #endif
    vWNo = mat3(modelMatrix) * nO;
    vWP = (modelMatrix * vec4(transformed, 1.)).xyz;
    vVN = normalize(transformedNormal);
    vHairInner = aHairInner;
    vFaceMask = aFaceMask;
    vUpperLip = aUpperLip;
  }`;

const CHAR_FRAG = /* glsl */`
  precision highp float;
  #include <packing>
  uniform sampler2D map;
  uniform sampler2D water;
  uniform sampler2D hairDepthTex;
  uniform vec2 hairDepthRes;
  uniform vec2 res;
  uniform vec2 uHairShadowUvOffset;
  uniform float uHairDepthEnabled;
  uniform float uDepthShadowBias;
  uniform float uCamNear;
  uniform float uCamFar;
  uniform vec3 L;
  uniform vec3 headC;
  uniform vec3 headUp;
  uniform vec3 headRight;
  uniform vec3 headFwd;
  uniform float uProp;
  uniform float debugRole;
  uniform float useRoleMap;
  uniform float pass;
  uniform sampler2D roleMap;
  uniform int uRole;
  uniform int uSub;
  uniform float uFace;
  uniform float uHairLayer;
  uniform float alphaCut;
  uniform float autoCut;
  uniform float uBlinkClose;
  uniform sampler2D faceSdf;
  uniform float useSdf;
  uniform float faceT;
  uniform float faceFlip;
  uniform float facePaint;
  uniform vec2 faceRectU;
  uniform float shadeShiftSkin;
  uniform float shadeSoft;

  // Profile uniforms (switched in 1 frame with zero recompilation)
  uniform int uRenderMode;
  uniform float uLipSoft;
  uniform float uWashAlpha;
  uniform float uGlossCut;
  uniform float uGlossPower;
  uniform float uBlushStrength;
  uniform vec3 uCreaseColor;
  uniform vec3 uWashColor;
  uniform vec3 cSkinShade;
  uniform vec3 uJawRimColor;
  uniform float uJawRimThreshold;
  uniform float uOuterWaterMix;
  uniform vec3 uOuterWaterTint;
  uniform vec3 uInnerCyanColor;
  uniform vec3 uInnerTipColor;
  uniform vec3 uAccentMagentaColor;
  uniform float uAccentAmount;
  uniform float uEyeThroughAlpha;
  uniform vec3 uClothInkColor;
  uniform vec3 uFeatureInkColor;
  uniform vec3 cLit;
  uniform vec3 rimCol;
  uniform vec3 navy;
  uniform vec3 cyan;
  uniform vec3 paper;

  varying vec2 vUv0;
  varying vec3 vWN;
  varying vec3 vWNo;
  varying vec3 vWP;
  varying vec3 vVN;
  varying float vHairInner;
  varying vec4 vFaceMask;
  varying float vUpperLip;

  float lumOf(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
  float step2(float e, float x){ float w = max(fwidth(x), 1e-4) * .8; return smoothstep(e - w, e + w, x); }

  float hairShadowTap(vec2 tapUv, float fragDist) {
    float hairDepth = unpackRGBAToDepth(texture2D(hairDepthTex, clamp(tapUv, vec2(.001), vec2(.999))));
    if (hairDepth >= .9995) return 0.;
    float hairDist = -perspectiveDepthToViewZ(hairDepth, uCamNear, uCamFar);
    float deltaDist = fragDist - hairDist;
    if (deltaDist > uDepthShadowBias && deltaDist < .28) {
      return smoothstep(uDepthShadowBias, uDepthShadowBias + .008, deltaDist);
    }
    return 0.;
  }

  float sampleHairShadow(vec2 suv) {
    if (uHairDepthEnabled < .5) return 0.;
    vec2 resSafe = max(hairDepthRes, vec2(2.0));
    vec2 texelSize = 1.0 / resSafe;
    vec2 hairUv = clamp(suv + uHairShadowUvOffset, vec2(.001), vec2(.999));
    vec2 texelPos = hairUv * resSafe - 0.5;
    vec2 f = fract(texelPos);
    vec2 baseUv = (floor(texelPos) + 0.5) * texelSize;
    float fragDist = -perspectiveDepthToViewZ(gl_FragCoord.z, uCamNear, uCamFar);
    float s00 = hairShadowTap(baseUv, fragDist);
    float s10 = hairShadowTap(baseUv + vec2(texelSize.x, 0.0), fragDist);
    float s01 = hairShadowTap(baseUv + vec2(0.0, texelSize.y), fragDist);
    float s11 = hairShadowTap(baseUv + texelSize, fragDist);
    return mix(mix(s00, s10, f.x), mix(s01, s11, f.x), f.y);
  }

  vec3 applyDualNormalLips(vec3 baseCol, vec3 nS, vec3 nO, vec3 V, float lipM, float lum, float darkCutHi, float upperMask) {
    float m = clamp(lipM, 0., 1.);
    if (m <= .05) return baseCol;
    float nO_up = dot(nO, headUp);
    float nS_up = dot(nS, headUp);
    float lipGate = smoothstep(.08, .20, m);
    float slitGate = smoothstep(.16, .32, m);
    float darkPaint = slitGate * (1. - smoothstep(darkCutHi - .08, darkCutHi + .02, lum));
    float foldGate = m > .75 ? smoothstep(.75, .88, m) : 0.;
    float downFold = 1. - smoothstep(-.45, -.25, nO_up);
    float shellDelta = max(0., nS_up - nO_up) + (1. - dot(nO, nS));
    float geomCrease = foldGate * max(downFold, smoothstep(.22, .50, shellDelta) * (nO_up < -.25 ? 1. : 0.));
    float creaseMask = clamp(lipGate * max(darkPaint, geomCrease), 0., 1.);

    float flatLipBias = smoothstep(.15, .55, m) * smoothstep(-.1, .12, nO_up) * (1. - smoothstep(.30, .43, nO_up));
    vec3 nLip = normalize(nO + headUp * (.16 * flatLipBias));
    float lowerCut = 1. - clamp(upperMask, 0., 1.);
    float lowerPillow = smoothstep(.20, .66, m) * lowerCut * smoothstep(-.35, .10, dot(nLip, headUp));
    float washMask = uLipSoft <= .001 ? 0. : clamp(lowerPillow * uLipSoft * uWashAlpha * (1. - creaseMask), 0., .85);
    vec3 nGloss = normalize(nS + headUp * .26 + headRight * .10);
    vec3 H = normalize(L + V);
    float ndh = max(0., dot(nGloss, H));
    float spec = pow(ndh, 22.);
    float glossSpec = uLipSoft <= .001 ? 0. : clamp(smoothstep(uGlossCut, 1., spec) * smoothstep(.05, .35, m) * uLipSoft * uGlossPower * lowerCut * (1. - creaseMask), 0., 1.);

    vec3 outCol = mix(baseCol, uWashColor, washMask);
    outCol = clamp(outCol + vec3(glossSpec), 0., 1.);
    outCol = mix(outCol, uCreaseColor, creaseMask);
    return outCol;
  }

  void main(){
    int role = uRole;
    int sub = uSub;
    float face = uFace;
    if (useRoleMap > .5) {
      vec4 rm = texture2D(roleMap, vUv0);
      role = rm.a > .5 ? int(rm.r * 255. + .5) : 1;
      sub = int(rm.g * 255. / 40. + .5);
      face = rm.b > .5 ? .9 : 0.;
    }
    if (pass > .5 && pass < 1.5 && role != 3) discard;
    if (pass > 1.5 && !(role == 4 && (sub == 1 || sub == 2))) discard;
    float eyeY = dot(vWP - headC, headUp);
    float blinkLidEdge = mix(.016, -.042, clamp(uBlinkClose, 0., 1.));
    if (uBlinkClose > .02 && role == 4 && (sub == 2 || sub == 3 || sub == 4) && eyeY > blinkLidEdge + .0012) {
      discard;
    }

    vec4 tex = texture2D(map, vUv0);
    vec3 srgb = pow(max(tex.rgb, 0.), vec3(1. / 2.2));
    float a = tex.a;
    if (a < alphaCut) discard;
    float lum = lumOf(srgb);
    vec3 n = normalize(vWN);
    vec3 nO = length(vWNo) > .5 ? normalize(vWNo) : n;
    vec3 V = normalize(cameraPosition - vWP);
    float ndl = dot(n, L);
    vec2 suv = gl_FragCoord.xy / res;
    vec3 wtr = texture2D(water, suv).rgb;
    float fres = 1. - abs(normalize(vVN).z);
    float hairShadow = face > 0. ? sampleHairShadow(suv) : 0.;

    int r = role;
    if (r == 6) r = lum > autoCut ? 1 : 2;

    vec3 col;
    float faceLitVal = 1.;
    const vec3 blushPink = vec3(1., .60, .74);
    const vec3 nosePink = vec3(1., .561, .722);

    if (uRenderMode == 3) {
      // lookdev-solid: neutral studio gray clay + geometry normal lighting
      float clayDot = .5 + .5 * dot(nO, L);
      col = mix(vec3(.32, .34, .38), vec3(.82, .84, .88), clayDot);
      if (face > 0.) col *= (1. - .35 * hairShadow);
      col = mix(col, uJawRimColor, step2(uJawRimThreshold, fres) * .25);
    } else if (uRenderMode == 2) {
      // lookdev-flat: unlit textured albedo + subtle hair depth shadow
      col = srgb;
      if (face > 0.) col = mix(col, col * cSkinShade, hairShadow * .75);
      if (r == 4 && sub == 1) col = uFeatureInkColor;
    } else if (uRenderMode == 1) {
      // lookdev-soft-toon: albedo-preserving soft anime toon
      float softShade = smoothstep(-.1, .35, ndl);
      if (r == 0 && face > 0.) {
        float sdfLit = smoothstep(shadeShiftSkin - shadeSoft, shadeShiftSkin + shadeSoft, ndl);
        if (useSdf > .5) {
          vec2 fu = faceFlip > .5 ? vec2(faceRectU.x + faceRectU.y - vUv0.x, vUv0.y) : vUv0;
          float sdfVal = texture2D(faceSdf, fu).r;
          float fw = max(fwidth(sdfVal), .012);
          sdfLit = smoothstep(faceT - fw, faceT + fw, sdfVal);
        }
        sdfLit *= (1. - hairShadow);
        faceLitVal = sdfLit;
        col = mix(srgb * cSkinShade, srgb, sdfLit);
        float nose = smoothstep(.12, .3, dot(n, L) - dot(nO, L));
        col = mix(col, mix(cyan, nosePink, .6), nose * .4 * facePaint);
        float texBlush = smoothstep(.15, .25, srgb.r - srgb.g) * smoothstep(.35, .6, srgb.r);
        float maskBlush = max(texBlush, vFaceMask.b * .65);
        col = mix(col, blushPink, maskBlush * uBlushStrength * facePaint);
        col = applyDualNormalLips(col, n, nO, V, vFaceMask.g, lum, .36, vUpperLip);
      } else if (r == 3) {
        float hInner = uHairLayer > .5 ? 1. : uHairLayer < -.5 ? 0. : clamp(vHairInner, 0., 1.);
        vec3 baseHair = mix(srgb * .74, srgb, softShade);
        col = mix(baseHair, mix(baseHair, uInnerCyanColor, .45), smoothstep(.42, .58, hInner));
      } else if (r == 4 && sub == 1) {
        col = uFeatureInkColor;
      } else if (r == 4 && sub == 5) {
        col = applyDualNormalLips(srgb, n, nO, V, 1., lum, .64, 0.);
      } else {
        col = mix(srgb * vec3(.72, .78, .92), srgb, softShade);
      }
      if (r == 0 || r == 1) {
        col = mix(col, uJawRimColor, step2(uJawRimThreshold, fres) * (face > 0. ? .35 : .25));
      }
    } else {
      // uRenderMode == 0: P3R Graphic (p3r-closeup-soft & p3r-graphic-flat)
      if (r == 0 || r == 1) {
        if (r == 1) {
          float clothLit = uLipSoft > .5 ? step2(.48, ndl) * (1. - step2(.58, fres)) : step2(.58, ndl);
          vec3 clothLitCol = uLipSoft > .5 ? vec3(.8627, .9333, 1.) : cLit;
          vec3 clothShadeCol = uLipSoft > .5 ? vec3(.5608, .7608, .9804) : vec3(.824, .918, 1.);
          col = mix(clothShadeCol, clothLitCol, clothLit);
        } else if (face <= 0.) {
          float skinBodyLit = step2(.48, ndl) * (1. - step2(.58, fres));
          col = mix(vec3(.5608, .7608, .9804), vec3(.8627, .9333, 1.), skinBodyLit);
        } else {
          col = cLit;
        }
        if (face > 0.) {
          float lit = smoothstep(shadeShiftSkin - shadeSoft, shadeShiftSkin + shadeSoft, ndl);
          if (useSdf > .5) {
            vec2 fu = faceFlip > .5 ? vec2(faceRectU.x + faceRectU.y - vUv0.x, vUv0.y) : vUv0;
            float sdfVal = texture2D(faceSdf, fu).r;
            float fw = max(fwidth(sdfVal) * .45, .0025);
            lit = smoothstep(faceT - fw, faceT + fw, sdfVal);
          }
          lit *= (1. - hairShadow);
          faceLitVal = lit;
          col = mix(cSkinShade, cLit, lit);
          float nose = smoothstep(.12, .3, dot(n, L) - dot(nO, L));
          col = mix(col, mix(cyan, nosePink, .6), nose * .55 * facePaint);
          float texBlush = smoothstep(.15, .25, srgb.r - srgb.g) * smoothstep(.35, .6, srgb.r);
          float blushAmt = max(texBlush, smoothstep(.30, .82, vFaceMask.b) * .52);
          col = mix(col, blushPink, blushAmt * uBlushStrength * (.45 + .55 * lit) * facePaint);
          float faceLipDarkCut = .55 - .09 * smoothstep(.14, .22, srgb.r - srgb.g);
          col = applyDualNormalLips(col, n, nO, V, vFaceMask.g, lum, faceLipDarkCut, vUpperLip);
          float jawRim = step2(uJawRimThreshold, fres) * smoothstep(.15, .55, vFaceMask.a);
          col = mix(col, uJawRimColor, jawRim * .85);
        }
        float inkCut = r == 0 ? .20 : .25;
        if (lum < inkCut && !(face > 0. && vFaceMask.g > .1)) col = uClothInkColor;
        if (r == 0 && face > 0. && dot(vWP - headC, headUp) > .058) col = vec3(.039, .102, .431);
        if (r == 1) {
          col = mix(col, rimCol, step2(.78, fres) * .9);
          if (lum < .72 || (abs(ndl) < .14 && dot(n, V) < .45)) col = uClothInkColor;
        }
      } else if (r == 2) {
        col = wtr * mix(vec3(1.), vec3(.188, .282, .784), .65);
        col = mix(col, rimCol, step2(.80, fres));
      } else if (r == 3) {
        vec3 dHead = vWP - headC;
        float headDist = length(dHead);
        vec3 rDir = headDist > 1e-4 ? dHead / headDist : vec3(0., 1., 0.);
        float nDotR = dot(n, rDir);
        float dUp = dot(dHead, headUp);
        float skullInward = clamp((.35 - nDotR) * 1.8, 0., 1.);
        float napeUndercut = smoothstep(.05, -.02, dUp) * (1. - smoothstep(.14, .18, headDist)) * smoothstep(.85, .35, nDotR);
        float backNape = smoothstep(.04, -.02, dUp) * smoothstep(.02, -.03, dot(dHead, headFwd)) * (1. - smoothstep(.14, .18, headDist));
        float crownRimFade = 1. - smoothstep(.00, .04, dUp);
        float hAuto = max(clamp(vHairInner, 0., 1.), max(skullInward * .9, max(napeUndercut, backNape))) * (1. - smoothstep(.04, .08, dUp));
        float hInner = uHairLayer > .5 ? 1. : uHairLayer < -.5 ? 0. : hAuto;
        float innerBlend = step2(.36, hInner);
        vec3 outerCol = wtr * mix(vec3(1.), uOuterWaterTint, uOuterWaterMix);
        outerCol = mix(outerCol, rimCol, smoothstep(.78, .92, fres) * .68 * crownRimFade);
        float tipFactor = clamp(.35 + .30 * clamp((dUp + .10) / .24, 0., 1.), 0., 1.);
        vec3 innerCol = mix(uInnerCyanColor, uInnerTipColor, tipFactor);
        col = mix(outerCol, innerCol, innerBlend);
        float undercutCrevice = step(-.04, -dUp) * step(-.15, dUp)
          * step(-.08, -dot(dHead, headFwd))
          * step(.015, abs(dot(dHead, headRight))) * step(abs(dot(dHead, headRight)), .115)
          * step(headDist, .22) * (1. - smoothstep(-.02, .42, nDotR));
        float accentMask = uHairLayer > 1.5 ? 1. : step(.28, hInner) * undercutCrevice;
        if (accentMask > .5 && uAccentAmount > .01) {
          col = mix(col, uAccentMagentaColor, smoothstep(0., .5, uAccentAmount));
        }
      } else if (r == 4) {
        if (sub == 1) col = uFeatureInkColor;
        else if (sub == 2) {
          vec3 deep = vec3(.04, .17, .69), sea = vec3(.11, .48, 1.);
          col = lum < .18 ? uFeatureInkColor : lum < .45 ? mix(deep, sea, (lum - .18) / .27) : mix(sea, cyan, clamp((lum - .45) / .35, 0., 1.));
        }
        else if (sub == 3) col = mix(vec3(.80, .90, .99), paper, step2(.5, lum));
        else if (sub == 4) col = paper;
        else if (sub == 5) col = applyDualNormalLips(vec3(1., .80, .84), n, nO, V, 1., lum, .64, 0.);
        else col = lum < .25 ? mix(uFeatureInkColor, navy, lum / .25) : lum < .6 ? mix(navy, cyan, (lum - .25) / .35) : mix(cyan, paper, (lum - .6) / .4);
      } else {
        col = uFeatureInkColor;
      }
    }

    if (uBlinkClose > .02 && uRenderMode != 3) {
      if (r == 4 && (sub == 2 || sub == 3 || sub == 4) && eyeY >= blinkLidEdge - .0012) {
        col = uFeatureInkColor;
      } else if (r == 0 && face > 0. && uBlinkClose > .29) {
        float eyeX = abs(dot(vWP - headC, headRight));
        float eyeZ = dot(vWP - headC, headFwd);
        if (eyeX >= .012 && eyeX <= .058 && eyeZ > .020 && eyeY >= blinkLidEdge - .0012 && eyeY <= .014) {
          if (eyeY <= blinkLidEdge + .0012) {
            col = uFeatureInkColor;
          } else if (uRenderMode == 0) {
            col = mix(cSkinShade, cLit, faceLitVal);
          } else {
            vec3 lidSkin = lum < .45 ? vec3(.93, .81, .73) : srgb;
            col = mix(lidSkin * cSkinShade, lidSkin, faceLitVal);
          }
        }
      }
    }

    gl_FragColor = vec4(col, r == 4 ? a : 1.);
    if (pass > 1.5) gl_FragColor = vec4(mix(mix(uInnerCyanColor, paper, .15), uFeatureInkColor, .55), uEyeThroughAlpha * a);
    if (debugRole > 2.5) { gl_FragColor = uProp > .5 ? vec4(0., 1., 1., 1.) : vec4(0.); return; }
    if (debugRole > 1.5) {
      gl_FragColor = r == 0 && face > 0. ? (dot(vWP - headC, headRight) > 0. ? vec4(1., 0., 0., 1.) : vec4(0., 0., 1., 1.)) : vec4(0.);
      return;
    }
    if (debugRole > .5) {
      vec3 id = r == 0 ? (face > 0. ? vec3(1., 0., 0.) : vec3(1., .5, 0.))
              : r == 1 ? vec3(1., 1., 0.)
              : r == 2 ? vec3(0., 0., 1.)
              : r == 3 ? vec3(0., 1., 0.)
              : r == 4 ? vec3(1., 0., 1.) : vec3(0.);
      gl_FragColor = vec4(id, 1.);
    }
  }`;

/**
 * Create the modular ShaderProfileEngine sharing uniforms across all character materials.
 */
export function createShaderProfileEngine(THREE, { waterRT, hairDepthTex = null, hairDepthPass = null } = {}) {
  const depthTex = hairDepthTex ?? hairDepthPass?.texture ?? null;
  const defaults = PROFILES['p3r-closeup-soft'];

  const uniforms = {
    water: { value: waterRT?.texture ?? null },
    hairDepthTex: { value: depthTex },
    hairDepthRes: { value: hairDepthPass?.depthRes ? hairDepthPass.depthRes.clone() : new THREE.Vector2(4, 4) },
    uHairDepthEnabled: { value: depthTex ? 1 : 0 },
    uHairShadowUvOffset: { value: new THREE.Vector2(0, 0) },
    uDepthShadowBias: { value: defaults.depthShadowBias },
    uCamNear: { value: 0.05 },
    uCamFar: { value: 50.0 },
    res: { value: new THREE.Vector2(8, 8) },
    L: { value: new THREE.Vector3(-0.55, 0.8, 0.2).normalize() },
    headC: { value: new THREE.Vector3() },
    headUp: { value: new THREE.Vector3(0, 1, 0) },
    headRight: { value: new THREE.Vector3(1, 0, 0) },
    headFwd: { value: new THREE.Vector3(0, 0, 1) },
    faceT: { value: 0 },
    faceFlip: { value: 0 },
    facePaint: { value: 1 },
    uBlinkClose: { value: 0 },
    autoCut: { value: 0.55 },
    shadeShiftSkin: { value: 0.3 },
    shadeSoft: { value: 0.02 },
    uRenderMode: { value: defaults.renderMode },
    uLipSoft: { value: defaults.lipSoft },
    uWashAlpha: { value: defaults.washAlpha },
    uGlossCut: { value: defaults.glossCut },
    uGlossPower: { value: defaults.glossPower },
    uBlushStrength: { value: defaults.blushStrength },
    uCreaseColor: { value: rawColor(THREE, defaults.creaseColor) },
    uWashColor: { value: rawColor(THREE, defaults.washColor) },
    cSkinShade: { value: rawColor(THREE, defaults.skinShadeColor) },
    uJawRimColor: { value: rawColor(THREE, defaults.jawRimColor) },
    uJawRimThreshold: { value: defaults.jawRimThreshold },
    uOuterWaterMix: { value: defaults.outerWaterMix },
    uOuterWaterTint: { value: rawColor(THREE, defaults.outerWaterTint) },
    uInnerCyanColor: { value: rawColor(THREE, defaults.innerCyanColor) },
    uInnerTipColor: { value: rawColor(THREE, defaults.innerTipColor) },
    uAccentMagentaColor: { value: rawColor(THREE, defaults.accentMagentaColor) },
    uAccentAmount: { value: defaults.accentAmount },
    uEyeThroughAlpha: { value: defaults.eyeThroughAlpha },
    uClothInkColor: { value: rawColor(THREE, defaults.clothInkColor) },
    uFeatureInkColor: { value: rawColor(THREE, defaults.featureInkColor) },
    cLit: { value: rawColor(THREE, '#F7FBFF') },
    rimCol: { value: rawColor(THREE, '#62E6FF') },
    navy: { value: rawColor(THREE, '#061A6E') },
    cyan: { value: rawColor(THREE, '#62E6FF') },
    paper: { value: rawColor(THREE, '#F7FBFF') },
  };

  let activeProfileId = 'p3r-closeup-soft';
  let activeShadowOffset = [...defaults.depthShadowOffset];
  let compileCount = 0;

  function makeCharMat({ role = 'LIGHT', map = null, transparent = false, sub = 0, hairHint = 'auto' } = {}) {
    const isFace = role === 'FACE';
    const R = ROLE[isFace ? 'SKIN' : role] ?? ROLE.LIGHT;
    const isHair = role === 'HAIR';
    const hairLayerVal = hairHint === 'inner' ? 1 : hairHint === 'accent' ? 2 : hairHint === 'outer' ? -1 : 0;

    const mat = new THREE.ShaderMaterial({
      vertexShader: BASE_VERT,
      fragmentShader: CHAR_FRAG,
      transparent,
      depthWrite: !transparent,
      side: THREE.DoubleSide,
      polygonOffset: isHair,
      polygonOffsetFactor: isHair ? -1 : 0,
      polygonOffsetUnits: isHair ? -2 : 0,
      uniforms: {
        ...uniforms,
        map: { value: map },
        uProp: { value: 0 },
        debugRole: { value: 0 },
        pass: { value: 0 },
        useRoleMap: { value: 0 },
        roleMap: { value: null },
        uRole: { value: R },
        uSub: { value: sub },
        uFace: { value: isFace ? 0.9 : 0 },
        uHairLayer: { value: hairLayerVal },
        alphaCut: { value: transparent ? 0.02 : 0.5 },
        faceSdf: { value: null },
        useSdf: { value: 0 },
        faceRectU: { value: new THREE.Vector2(0, 1) },
      },
    });
    compileCount++;
    return mat;
  }

  function clonePassMat(srcMat, passNo) {
    const m = srcMat.clone();
    for (const k of Object.keys(uniforms)) m.uniforms[k] = uniforms[k];
    m.uniforms.pass.value = passNo;
    return m;
  }

  function applyProfile(profileId, lookdevOverride = null) {
    const base = PROFILES[profileId] ?? PROFILES['p3r-closeup-soft'];
    activeProfileId = PROFILES[profileId] ? profileId : 'p3r-closeup-soft';
    const f = lookdevOverride?.face;
    const l = lookdevOverride?.lips;
    const h = lookdevOverride?.hair;
    const o = lookdevOverride?.outlines;

    uniforms.uRenderMode.value = base.renderMode;
    uniforms.uLipSoft.value = l?.lipSoft ?? base.lipSoft;
    uniforms.uWashAlpha.value = l?.washAlpha ?? base.washAlpha;
    uniforms.uGlossCut.value = l?.glossCut ?? base.glossCut;
    uniforms.uGlossPower.value = l?.glossPower ?? base.glossPower;
    uniforms.uBlushStrength.value = f?.blushStrength ?? base.blushStrength;
    setRawColor(uniforms.uCreaseColor.value, l?.creaseColor ?? base.creaseColor);
    setRawColor(uniforms.uWashColor.value, l?.washColor ?? base.washColor);
    setRawColor(uniforms.cSkinShade.value, f?.skinShadeColor ?? base.skinShadeColor);
    setRawColor(uniforms.uJawRimColor.value, f?.jawRimColor ?? base.jawRimColor);
    uniforms.uJawRimThreshold.value = f?.jawRimThreshold ?? base.jawRimThreshold;
    uniforms.uOuterWaterMix.value = h?.outerWaterMix ?? base.outerWaterMix;
    setRawColor(uniforms.uOuterWaterTint.value, h?.outerWaterTint ?? base.outerWaterTint);
    setRawColor(uniforms.uInnerCyanColor.value, h?.innerCyanColor ?? base.innerCyanColor);
    setRawColor(uniforms.uInnerTipColor.value, h?.innerTipColor ?? base.innerTipColor);
    setRawColor(uniforms.uAccentMagentaColor.value, h?.accentMagentaColor ?? base.accentMagentaColor);
    uniforms.uAccentAmount.value = h?.accentAmount ?? base.accentAmount;
    uniforms.uDepthShadowBias.value = h?.depthShadowBias ?? base.depthShadowBias;
    uniforms.uEyeThroughAlpha.value = h?.eyeThroughAlpha ?? base.eyeThroughAlpha;
    setRawColor(uniforms.uClothInkColor.value, o?.clothInkColor ?? base.clothInkColor);
    setRawColor(uniforms.uFeatureInkColor.value, o?.featureInkColor ?? base.featureInkColor);

    activeShadowOffset = h?.depthShadowOffset ?? base.depthShadowOffset;
    return activeProfileId;
  }

  function updateFrame({ cam, headBasis, lightDir, res, hairDepthPass: passRef, blinkClose } = {}) {
    if (cam) {
      uniforms.uCamNear.value = cam.near ?? 0.05;
      uniforms.uCamFar.value = cam.far ?? 50.0;
    }
    if (headBasis) {
      if (headBasis.center) uniforms.headC.value.copy(headBasis.center);
      if (headBasis.up) uniforms.headUp.value.copy(headBasis.up);
      if (headBasis.right) uniforms.headRight.value.copy(headBasis.right);
      if (headBasis.fwd) uniforms.headFwd.value.copy(headBasis.fwd);
    }
    if (lightDir) uniforms.L.value.copy(lightDir).normalize();
    if (res) uniforms.res.value.copy(res);
    if (blinkClose !== undefined) uniforms.uBlinkClose.value = blinkClose;

    const passObj = passRef ?? hairDepthPass;
    if (passObj) {
      uniforms.hairDepthTex.value = passObj.texture;
      uniforms.uHairDepthEnabled.value = passObj.hasHair ? 1 : 0;
      uniforms.uHairShadowUvOffset.value.copy(passObj.uvOffset);
      if (passObj.depthRes) uniforms.hairDepthRes.value.copy(passObj.depthRes);
    }
  }

  return {
    baseVert: BASE_VERT,
    uniforms,
    makeCharMat,
    clonePassMat,
    applyProfile,
    updateFrame,
    getProfileId: () => activeProfileId,
    getShadowOffset: () => activeShadowOffset,
    getCompileCount: () => compileCount,
  };
}
