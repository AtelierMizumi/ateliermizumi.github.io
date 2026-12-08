import * as THREE from 'three';

export interface Mp3PropsHandle {
  setState(opts: { visible: boolean; playing: boolean; beat: number }): void;
  dispose(): void;
}

export function createMp3RigProps(rig: { getBoneNode(name: string, required?: boolean): any }): Mp3PropsHandle {
  const playerGroup = new THREE.Group();
  const headphonesGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geometries.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { materials.push(m); return m; };

  const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0A1A4F', roughness: 0.25, metalness: 0.72 }));
  const screenMat = trackMat(new THREE.MeshBasicMaterial({ color: '#16CFFB' }));
  const wheelMat = trackMat(new THREE.MeshBasicMaterial({ color: '#F7FBFF' }));
  const accentMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FF7AD0' }));

  // Sleek pocket MP3 player sized cleanly for VRM hand (~6.5 x 11 x 1.5 cm)
  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.062, 0.106, 0.015)), bodyMat);
  const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.044, 0.032)), screenMat);
  screen.position.set(0, 0.022, 0.0082);
  const wheel = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.008, 0.020, 20)), wheelMat);
  wheel.position.set(0, -0.020, 0.0082);
  const led = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.038, 0.005)), accentMat);
  led.position.set(0, -0.045, 0.0082);

  playerGroup.add(chassis, screen, wheel, led);
  playerGroup.traverse((o) => { o.frustumCulled = false; });
  playerGroup.position.set(0.015, 0.032, 0.032);
  playerGroup.rotation.set(-0.25, 0.35, 0.12);
  playerGroup.visible = false;

  // Minimalist over-ear studio headphones attached to normalized head bone (+Y up, +-X ears)
  const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.106, 0.008, 8, 24, Math.PI)), bodyMat);
  band.position.set(0, 0.092, -0.004);
  const cupGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 18));
  const ringGeo = trackGeo(new THREE.RingGeometry(0.020, 0.026, 18));

  for (const side of [-1, 1] as const) {
    const cup = new THREE.Mesh(cupGeo, bodyMat);
    cup.rotation.z = Math.PI * 0.5;
    cup.position.set(side * 0.104, 0.088, -0.004);
    const glow = new THREE.Mesh(ringGeo, screenMat);
    glow.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    glow.position.set(side * 0.113, 0.088, -0.004);
    headphonesGroup.add(cup, glow);
  }
  headphonesGroup.add(band);
  headphonesGroup.traverse((o) => { o.frustumCulled = false; });
  headphonesGroup.visible = false;

  const handNode = rig.getBoneNode('rightHand') || rig.getBoneNode('leftHand');
  const headNode = rig.getBoneNode('head', false) || rig.getBoneNode('head');
  if (handNode) handNode.add(playerGroup);
  if (headNode) headNode.add(headphonesGroup);

  const glowCol = new THREE.Color('#16CFFB');
  const beatCol = new THREE.Color('#7DF6FF');

  return {
    setState({ visible, playing, beat }) {
      const show = Boolean(visible);
      playerGroup.visible = show && Boolean(handNode);
      headphonesGroup.visible = show && Boolean(headNode);
      if (show) {
        const pulse = playing ? Math.max(0, Math.min(1, beat)) : 0;
        screenMat.color.copy(glowCol).lerp(beatCol, pulse * 0.85);
        accentMat.color.set(playing ? '#FF7AD0' : '#4C79B8');
      }
    },
    dispose() {
      playerGroup.removeFromParent();
      headphonesGroup.removeFromParent();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
