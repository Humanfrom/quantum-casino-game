import * as THREE from "three";
import { CARD_HEIGHT, CARD_WIDTH, type PickTarget } from "../layout";

export type ScreenTarget = {
  key: string;
  label: string;
  target: PickTarget;
  x: number;
  y: number;
  width: number;
  height: number;
  selected: boolean;
};

/** A semantic DOM target's screen rectangle is derived from its actual 3D transform. */
export function projectTarget(
  object: THREE.Object3D,
  target: PickTarget,
  label: string,
  camera: THREE.Camera,
  width: number,
  height: number,
  selected = false
): ScreenTarget {
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ].map(([x, z]) => {
    const point = new THREE.Vector3((x * CARD_WIDTH) / 2, 0.04, (z * CARD_HEIGHT) / 2);
    object.localToWorld(point);
    point.project(camera);
    return { x: ((point.x + 1) * width) / 2, y: ((-point.y + 1) * height) / 2 };
  });
  const x = Math.min(...corners.map((point) => point.x));
  const y = Math.min(...corners.map((point) => point.y));
  return {
    key: target.kind === "deck" ? "deck" : `${target.kind}-${target.playerId}-${target.index}`,
    label,
    target,
    x,
    y,
    width: Math.max(...corners.map((point) => point.x)) - x,
    height: Math.max(...corners.map((point) => point.y)) - y,
    selected
  };
}
