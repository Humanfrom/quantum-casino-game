import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CARD_HEIGHT, CARD_WIDTH, DECK_POSITION } from "./layout";
import { createGridTexture, createLabelTexture } from "./textures";

export const tableOutline = (width: number, depth: number, radius: number) => {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -depth / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + depth - radius);
  shape.quadraticCurveTo(x + width, y + depth, x + width - radius, y + depth);
  shape.lineTo(x + radius, y + depth);
  shape.quadraticCurveTo(x, y + depth, x, y + depth - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
};

/** An instrument workplane, deliberately independent from the game-state projection. */
export const makeTable = (backTexture: THREE.Texture) => {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(16.8, 0.22, 10.85, 3, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x172236, roughness: 0.78, metalness: 0.16 })
  );
  body.position.y = -0.22;
  group.add(body);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(16.5, 10.55),
    new THREE.MeshStandardMaterial({
      color: 0xa7bcd1,
      map: createGridTexture(),
      roughness: 0.92,
      metalness: 0
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.095;
  plane.receiveShadow = true;
  group.add(plane);
  const outline = tableOutline(16.5, 10.55, 0.06)
    .getPoints(24)
    .map((point) => new THREE.Vector3(point.x, -0.09, -point.y));
  group.add(
    new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(outline),
      new THREE.LineBasicMaterial({ color: 0x3d617b, transparent: true, opacity: 0.65 })
    )
  );

  const deckGroup = new THREE.Group();
  deckGroup.position.set(DECK_POSITION.x, 0.02, DECK_POSITION.z);
  for (let i = 0; i < 5; i++) {
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(CARD_WIDTH * 0.8, 0.027, CARD_HEIGHT * 0.8, 2, 0.018),
      new THREE.MeshStandardMaterial({ color: 0x446076, roughness: 0.8 })
    );
    mesh.position.y = i * 0.03;
    mesh.castShadow = true;
    deckGroup.add(mesh);
  }
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(CARD_WIDTH * 0.8, CARD_HEIGHT * 0.8),
    new THREE.MeshStandardMaterial({ map: backTexture })
  );
  back.rotation.x = -Math.PI / 2;
  back.position.y = 0.14;
  deckGroup.add(back);
  group.add(deckGroup);
  const addLabel = (text: string, x: number, z: number, width = 2.2) => {
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(width, 0.17),
      new THREE.MeshBasicMaterial({
        map: createLabelTexture(text),
        transparent: true,
        opacity: 0.65,
        depthWrite: false
      })
    );
    label.rotation.x = -Math.PI / 2;
    label.position.set(x, -0.075, z);
    group.add(label);
  };
  addLabel("ИСТОЧНИК", -6.45, 1.12);
  addLabel("АРХИВ", 6.45, 1.3);
  addLabel("∑ P(k) = 1", 0, 0, 2.5);
  addLabel("QUANTUM LAB / DISCRETE STATE EXPERIMENT", 0, -4.98, 7.8);
  return { group, deckGroup };
};
