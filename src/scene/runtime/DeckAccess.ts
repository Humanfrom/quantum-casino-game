import * as THREE from "three";
import { CARD_HEIGHT, CARD_WIDTH, DECK_POSITION } from "../layout";
import type { Pickable } from "./SceneInput";
import { projectTarget, type ScreenTarget } from "./projection";

/** A permanent deck inspection target, also present after the draw pile is exhausted. */
export class DeckAccess {
  readonly root = new THREE.Group();
  private readonly hit = new THREE.Mesh(
    new THREE.BoxGeometry(CARD_WIDTH, 0.26, CARD_HEIGHT),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );

  constructor() {
    this.root.position.set(DECK_POSITION.x, 0.19, DECK_POSITION.z);
    this.root.add(this.hit);
  }

  pickables(): Pickable[] {
    return [{ object: this.hit, target: { kind: "deck" } }];
  }

  project(camera: THREE.Camera, width: number, height: number): ScreenTarget[] {
    const target = projectTarget(this.root, { kind: "deck" }, "Посмотреть колоду", camera, width, height);
    const centerX = target.x + target.width / 2;
    const centerY = target.y + target.height / 2;
    return centerX >= 0 && centerX <= width && centerY >= 0 && centerY <= height ? [target] : [];
  }

  dispose() {
    this.hit.geometry.dispose();
    this.hit.material.dispose();
    this.root.removeFromParent();
  }
}
