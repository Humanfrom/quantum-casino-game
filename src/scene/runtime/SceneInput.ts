import * as THREE from "three";
import type { PickTarget } from "../layout";

export type Pickable = { object: THREE.Object3D; target: PickTarget };
export function sameTarget(first: PickTarget | null, second: PickTarget | null) {
  return Boolean(
    first &&
    second &&
    first.kind === second.kind &&
    (first.kind === "deck" || (first.playerId === second.playerId && first.index === second.index))
  );
}

/** Maps pointer events to scene objects; projected keyboard input uses the same PickTarget. */
export class SceneInput {
  private readonly abort = new AbortController();
  private readonly pointer = new THREE.Vector2(-100, -100);
  private readonly raycaster = new THREE.Raycaster();
  private down = { x: 0, y: 0 };
  focused: PickTarget | null = null;
  hovered: PickTarget | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly camera: THREE.Camera,
    private readonly pickables: () => Pickable[],
    private readonly canPick: () => boolean,
    onPick: (target: PickTarget) => void
  ) {
    const signal = this.abort.signal;
    canvas.addEventListener("pointermove", (event) => this.move(event), { signal });
    canvas.addEventListener("pointerleave", () => this.clear(), { signal });
    canvas.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0) return;
        this.down = { x: event.clientX, y: event.clientY };
        this.move(event);
      },
      { signal }
    );
    canvas.addEventListener(
      "pointerup",
      (event) => {
        if (event.button !== 0 || Math.hypot(event.clientX - this.down.x, event.clientY - this.down.y) > 14) return;
        this.move(event);
        const target = this.pick();
        if (target && (target.kind === "deck" || this.canPick())) onPick(target);
        if (event.pointerType === "touch") this.clear();
      },
      { signal }
    );
  }

  private move(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      (-(event.clientY - rect.top) / rect.height) * 2 + 1
    );
  }
  private clear() {
    this.pointer.set(-100, -100);
    this.hovered = null;
  }
  private pick() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const pickables = this.pickables();
    const hit = this.raycaster.intersectObjects(
      pickables.map(({ object }) => object),
      false
    )[0];
    return hit ? (pickables.find(({ object }) => object === hit.object)?.target ?? null) : null;
  }
  update() {
    const target = this.pick();
    this.hovered = target && (target.kind === "deck" || this.canPick()) ? target : null;
    this.canvas.style.cursor = this.hovered ? "pointer" : "default";
  }
  dispose() {
    this.abort.abort();
  }
}
