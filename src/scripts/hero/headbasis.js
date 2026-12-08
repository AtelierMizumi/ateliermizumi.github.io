// Head frame for the face shader (fringe band, SDF threshold, hair inner/outer).
// Preset mode reads the normalized head (world-aligned at rest). Godot mode animates the raw Mixamo bones,
// whose local axes are rotated, so the frame is rawWorldQ * restQ^-1 (review C1).
export function headFrame(THREE, { worldQ, restQ, worldPos, offset }) {
  const q = worldQ.clone().multiply(restQ.clone().invert());
  return {
    q,
    right: new THREE.Vector3(1, 0, 0).applyQuaternion(q),
    up: new THREE.Vector3(0, 1, 0).applyQuaternion(q),
    fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(q),
    center: worldPos.clone().add(offset.clone().applyQuaternion(q)),    // not localToWorld: bone scale must not scale the offset
  };
}
