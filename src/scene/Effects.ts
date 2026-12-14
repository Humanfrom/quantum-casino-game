import * as THREE from "three";
import type { Point3 } from "./layout";

type Signal = { mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; age: number; duration: number };

/** Restrained measurement signals. No ambient particles or decorative celebration loop. */
export class Effects {
  readonly root = new THREE.Group();
  enabled = true;
  private readonly signals: Signal[] = [];

  pulse(position: Point3, color = 0x71bfdc, large = false) {
    if (!this.enabled) return;
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1, 64),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(position.x, Math.max(position.y, 0.03) + 0.01, position.z);
    mesh.scale.setScalar(0.1);
    this.root.add(mesh);
    this.signals.push({ mesh, age: 0, duration: large ? 0.85 : 0.6 });
  }

  celebrate(time: number) {
    void time;
    this.pulse({ x: 0, y: 0.05, z: 0 }, 0x9e9aeb, true);
  }

  update(_time: number, delta: number, reducedMotion: boolean) {
    for (let index = this.signals.length - 1; index >= 0; index--) {
      const signal = this.signals[index];
      signal.age += delta;
      const progress = Math.min(1, signal.age / signal.duration);
      signal.mesh.scale.setScalar(0.15 + progress * 1.6);
      signal.mesh.material.opacity = (1 - progress) * 0.4;
      signal.mesh.visible = this.enabled && !reducedMotion;
      if (progress === 1) {
        signal.mesh.removeFromParent();
        signal.mesh.geometry.dispose();
        signal.mesh.material.dispose();
        this.signals.splice(index, 1);
      }
    }
  }
  reset() {
    for (const signal of this.signals) {
      signal.mesh.removeFromParent();
      signal.mesh.geometry.dispose();
      signal.mesh.material.dispose();
    }
    this.signals.length = 0;
  }
  dispose() {
    this.reset();
    this.root.removeFromParent();
  }
}
