import * as THREE from "three";
import type { GameStore } from "../../stores/game";
import type { PlayerId } from "../../engine/game/player";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  canHumanAct,
  slotPosition,
  viewPlayer,
  type CardPickTarget,
  type PickTarget
} from "../layout";
import { tableOutline } from "../table";
import { createLabelTexture } from "../textures";
import { disposeObjects } from "./dispose";
import { sameTarget, type Pickable } from "./SceneInput";
import { projectTarget } from "./projection";

type Slot = {
  root: THREE.Group;
  mesh: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>;
  line: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  target: CardPickTarget;
  interactive: boolean;
  occupied: boolean;
  label: string;
};

/** Specimen sockets and row annotations; knows only the public board projection. */
export class SlotLayer {
  readonly root = new THREE.Group();
  private readonly slots: Slot[] = [];
  private readonly labels: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private labelSignature = "";

  constructor() {
    for (const playerId of [0, 1] as const) {
      for (let index = 0; index < 5; index++) {
        const shape = tableOutline(CARD_WIDTH + 0.07, CARD_HEIGHT + 0.07, 0.055);
        const root = new THREE.Group();
        const mesh = new THREE.Mesh(
          new THREE.ShapeGeometry(shape),
          new THREE.MeshBasicMaterial({
            color: 0x477fa9,
            transparent: true,
            opacity: 0.05,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
        mesh.rotation.x = -Math.PI / 2;
        const line = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(
            shape.getPoints(8).map((point) => new THREE.Vector3(point.x, 0.006, -point.y))
          ),
          new THREE.LineBasicMaterial({ color: 0x4e7e9e, transparent: true, opacity: 0.35 })
        );
        const label = new THREE.Mesh(
          new THREE.PlaneGeometry(0.65, 0.14),
          new THREE.MeshBasicMaterial({
            map: createLabelTexture(`|${index + 1}〉`, "#6d94b0"),
            transparent: true,
            opacity: 0.5,
            depthWrite: false
          })
        );
        label.rotation.x = -Math.PI / 2;
        label.position.y = 0.008;
        root.add(mesh, line, label);
        this.root.add(root);
        this.slots.push({
          root,
          mesh,
          line,
          target: { kind: "slot", playerId, index },
          interactive: false,
          occupied: false,
          label: ""
        });
      }
    }
    for (const z of [-2.63, 2.57]) {
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 0.3),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false })
      );
      label.rotation.x = -Math.PI / 2;
      label.position.set(0, -0.025, z);
      this.labels.push(label);
      this.root.add(label);
    }
  }

  sync(state: GameStore) {
    const viewer = viewPlayer(state);
    for (const slot of this.slots) {
      const position = slotPosition(slot.target.playerId, slot.target.index, viewer);
      slot.root.position.set(position.x, 0.005, position.z);
      slot.interactive =
        canHumanAct(state) &&
        slot.target.playerId === state.activePlayerId &&
        (Boolean(state.players[slot.target.playerId].table[slot.target.index]) ||
          state.selectedHandIndices.length === 1);
      slot.occupied = Boolean(state.players[slot.target.playerId].table[slot.target.index]);
      slot.label = `Поле ${slot.target.index + 1} — ${state.players[slot.target.playerId].name}`;
    }
    const opponent: PlayerId = viewer === 0 ? 1 : 0;
    const signature = `${viewer}:${state.players[opponent].name}`;
    if (signature !== this.labelSignature) {
      this.labelSignature = signature;
      [opponent, viewer].forEach((id, index) => {
        this.labels[index].material.map?.dispose();
        this.labels[index].material.map = createLabelTexture(`${state.players[id].name} / ОТКРЫТЫЕ СОСТОЯНИЯ`);
        this.labels[index].material.needsUpdate = true;
      });
    }
  }
  update(time: number, hovered: PickTarget | null, focused: PickTarget | null, reducedMotion: boolean) {
    for (const slot of this.slots) {
      const over = sameTarget(slot.target, hovered) || sameTarget(slot.target, focused);
      slot.mesh.material.opacity = slot.interactive
        ? over
          ? 0.2
          : 0.09 + (reducedMotion ? 0 : Math.sin(time * 2) * 0.012)
        : 0.035;
      slot.line.material.color.set(slot.interactive ? 0x71c9ec : 0x4e718b);
      slot.line.material.opacity = slot.interactive ? (over ? 0.95 : 0.65) : 0.35;
    }
  }
  pickables(): Pickable[] {
    return this.slots.flatMap((slot) => (slot.interactive ? [{ object: slot.mesh, target: slot.target }] : []));
  }
  project(camera: THREE.Camera, width: number, height: number) {
    return this.slots.flatMap((slot) =>
      slot.interactive && !slot.occupied
        ? [projectTarget(slot.root, slot.target, slot.label, camera, width, height)]
        : []
    );
  }
  dispose() {
    disposeObjects(this.root);
  }
}
