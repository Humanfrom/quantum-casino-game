import * as THREE from "three";
import type { CardVisual } from "../CardVisual";
import { disposeObjects } from "./dispose";

/** Draws correlations only between visible cards, preserving hidden-hand information. */
export class EntanglementLinks {
  readonly root = new THREE.Group();
  private readonly lines: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>[] = [];
  enabled = true;

  constructor() {
    for (let index = 0; index < 5; index++) {
      const geometry = new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(33 * 3), 3)
      );
      const line = new THREE.Line(
        geometry,
        new THREE.LineBasicMaterial({ color: 0xa29deb, transparent: true, opacity: 0.55, depthWrite: false })
      );
      line.visible = false;
      this.lines.push(line);
      this.root.add(line);
    }
  }
  update(cards: Map<string, CardVisual>) {
    const selected = [...cards.values()].find((card) => card.placement.selected && card.quantum);
    const linked = selected
      ? [...cards.values()].filter(
          (card) =>
            card !== selected &&
            card.quantum &&
            !card.placement.faceDown &&
            card.placement.card.state === selected.placement.card.state
        )
      : [];
    this.lines.forEach((line, index) => {
      const end = linked[index];
      line.visible = Boolean(this.enabled && selected && end);
      if (!selected || !end) return;
      const start = selected.root.position.clone();
      const finish = end.root.position.clone();
      const middle = start.clone().lerp(finish, 0.5);
      middle.y += 0.55;
      const curve = new THREE.QuadraticBezierCurve3(start, middle, finish);
      const positions = line.geometry.attributes.position;
      for (let i = 0; i <= 32; i++) {
        const point = curve.getPoint(i / 32);
        positions.setXYZ(i, point.x, point.y, point.z);
      }
      positions.needsUpdate = true;
      line.geometry.computeBoundingSphere();
    });
  }
  dispose() {
    disposeObjects(this.root);
  }
}
