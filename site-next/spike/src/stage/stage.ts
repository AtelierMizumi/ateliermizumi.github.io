import * as THREE from 'three';

declare global { interface Window { __stageCount: number; __stage?: Stage } }

/** One WebGL stage. `dispose()` must release the GL context (browsers cap live contexts). */
export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 10);
  private raf = 0;
  private mesh: THREE.Mesh;

  constructor(host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    this.renderer.setSize(240, 160);
    host.appendChild(this.renderer.domElement);
    this.camera.position.z = 3;
    this.mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.6, 0.2, 64, 8), new THREE.MeshNormalMaterial());
    this.scene.add(this.mesh);
    window.__stageCount = (window.__stageCount ?? 0) + 1;
    const tick = () => { this.mesh.rotation.y += 0.02; this.renderer.render(this.scene, this.camera); this.raf = requestAnimationFrame(tick); };
    tick();
  }
  get contextAlive(): boolean { return !this.renderer.getContext().isContextLost(); }
  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    window.__stageCount -= 1;
  }
}
