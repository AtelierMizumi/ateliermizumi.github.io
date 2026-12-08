// Face-shell normals (research B1): shade the face as if it were a smooth ellipsoid "mask",
// so nose and lips stop making shadow noise. Baked once at load, in head space.

export function fitEllipsoid(positions) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], positions[i + k]); hi[k] = Math.max(hi[k], positions[i + k]);
  }
  return { center: lo.map((v, k) => (v + hi[k]) / 2), radii: lo.map((v, k) => (hi[k] - v) / 2 * 1.08) };
}

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function blendFaceNormals(positions, normals, fit, falloff = { inner: .55, outer: .95 }) {
  const [cx, cy, cz] = fit.center, [a, b, c] = fit.radii, out = new Float32Array(normals.length);
  for (let i = 0; i < positions.length; i += 3) {
    const dx = positions[i] - cx, dy = positions[i + 1] - cy, dz = positions[i + 2] - cz;
    const r = Math.hypot(dx / a, dy / b);
    const w = 1 - smoothstep(falloff.inner, falloff.outer, r);
    let ex = dx / (a * a), ey = dy / (b * b), ez = dz / (c * c);
    const el = Math.hypot(ex, ey, ez) || 1; ex /= el; ey /= el; ez /= el;
    let nx = normals[i] + (ex - normals[i]) * w, ny = normals[i + 1] + (ey - normals[i + 1]) * w, nz = normals[i + 2] + (ez - normals[i + 2]) * w;
    const nl = Math.hypot(nx, ny, nz) || 1;
    out[i] = nx / nl; out[i + 1] = ny / nl; out[i + 2] = nz / nl;
  }
  return out;
}

/**
 * Build a 4-channel normalized [0..1] face feature mask in head-local ellipsoid space:
 * R = frontal shell, G = lip/mouth target box, B = cheek/nose blush band, A = jaw/chin rim region.
 */
export function buildFaceFeatureMask(positions, fit) {
  const count = Math.floor(positions.length / 3);
  const out = new Float32Array(count * 4);
  const [cx, cy, cz] = fit.center;
  const rx = Math.max(fit.radii[0] || 1, 1e-6);
  const ry = Math.max(fit.radii[1] || 1, 1e-6);
  const rz = Math.max(fit.radii[2] || 1, 1e-6);

  for (let i = 0; i < count; i++) {
    const p = i * 3;
    const q = i * 4;
    const nx = (positions[p] - cx) / rx;
    const ny = (positions[p + 1] - cy) / ry;
    const nz = (positions[p + 2] - cz) / rz;

    const frontR = smoothstep(0.0, 0.35, nz) * (1 - smoothstep(0.55, 1.05, Math.hypot(nx, ny)));
    const lipRy = ny < -0.59 ? 0.14 : 0.10;
    const lipDist = Math.hypot(Math.abs(nx) / 0.16, Math.abs(ny + 0.59) / lipRy);
    const lipG = lipDist >= 1 - 1e-6 ? 0 : (1 - smoothstep(0.45, 1.0, lipDist)) * smoothstep(0.25, 0.45, nz);
    const blushDist = Math.hypot(Math.abs(nx) / 0.65, Math.abs(ny + 0.05) / 0.20);
    const blushB = (1 - smoothstep(0.3, 1.0, blushDist)) * smoothstep(0.25, 0.45, nz);
    const jawA = (1 - smoothstep(-0.35, -0.15, ny)) * smoothstep(-0.1, 0.2, nz);

    out[q] = frontR;
    out[q + 1] = lipG;
    out[q + 2] = blushB;
    out[q + 3] = jawA;
  }

  return out;
}

// mesh: SkinnedMesh; headBone: the raw head bone in mesh.skeleton; isFace(vertexIndex) selects face vertices (default: all)
export function applyFaceShell(THREE, mesh, headBone, isFace = () => true) {
  const sk = mesh.skeleton, idx = sk ? sk.bones.indexOf(headBone) : -1;
  if (idx < 0) return 0;
  if (mesh.geometry.userData.faceShell) return 0;                // clones share geometry: blend once (review I1)
  // head space = rest-pose world axes (the normalized humanoid frame the shader uses), not the raw bone's local axes,
  // which are rotated on Mixamo rigs; the ellipsoid fit recenters, so only the orientation matters
  const toHead = mesh.bindMatrix.clone();
  const nToHead = new THREE.Matrix3().getNormalMatrix(toHead), nFromHead = nToHead.clone().invert();
  const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal;
  const ids = []; for (let i = 0; i < pos.count; i++) if (isFace(i)) ids.push(i);
  if (!ids.length) return 0;
  mesh.geometry.setAttribute('normalOrig', nor.clone());           // v3 §3: the real normals, for the nose / cheek mark
  const P = new Float32Array(ids.length * 3), N = new Float32Array(ids.length * 3), v = new THREE.Vector3();
  ids.forEach((vi, j) => {
    v.fromBufferAttribute(pos, vi).applyMatrix4(toHead).toArray(P, j * 3);
    v.fromBufferAttribute(nor, vi).applyMatrix3(nToHead).normalize().toArray(N, j * 3);
  });
  const fit = fitEllipsoid(P);
  const out = blendFaceNormals(P, N, fit);
  const faceMask = buildFaceFeatureMask(P, fit);
  const fullMask = new Float32Array(pos.count * 4);
  const upperLip = new Float32Array(pos.count);
  const cy = fit.center[1];
  const ry = Math.max(fit.radii[1] || 1, 1e-6);
  ids.forEach((vi, j) => {
    v.fromArray(out, j * 3).applyMatrix3(nFromHead).normalize();
    nor.setXYZ(vi, v.x, v.y, v.z);
    fullMask.set(faceMask.subarray(j * 4, j * 4 + 4), vi * 4);
    const ny = (P[j * 3 + 1] - cy) / ry;
    upperLip[vi] = smoothstep(-0.575, -0.535, ny);
  });
  mesh.geometry.setAttribute('aFaceMask', new THREE.BufferAttribute(fullMask, 4));
  mesh.geometry.setAttribute('aUpperLip', new THREE.BufferAttribute(upperLip, 1));
  nor.needsUpdate = true; mesh.geometry.userData.faceShell = true;
  return ids.length;
}
