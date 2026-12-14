import * as THREE from "three";
import type { GameStore } from "../../stores/game";
import { CardVisual } from "../CardVisual";
import { Effects } from "../Effects";
import { buildCardLayout, DISCARD_POSITION, type PickTarget } from "../layout";
import { sameTarget, type Pickable } from "./SceneInput";
import { projectTarget } from "./projection";

/** Reconciles game cards with visual objects and owns their movement lifecycle. */
export class CardCollection {
  readonly cards = new Map<string, CardVisual>();
  busyUntil = 0;
  private gameId = -1;
  private selectedId: string | null = null;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly backTexture: THREE.Texture,
    private readonly effects: Effects
  ) {}

  sync(state: GameStore, time: number, reducedMotion: boolean) {
    const newGame = this.gameId !== state.gameId;
    if (newGame) {
      this.dispose();
      this.effects.reset();
      this.gameId = state.gameId;
      this.busyUntil = time;
    }
    const active = state.players[state.activePlayerId];
    this.selectedId = state.selectedHandIndex === null ? null : (active.hand[state.selectedHandIndex]?.id ?? null);
    const live = new Set<string>();
    for (const placement of buildCardLayout(state)) {
      live.add(placement.card.id);
      let visual = this.cards.get(placement.card.id);
      const fresh = !visual;
      const collapsed = Boolean(visual?.quantum && !placement.card.isEntangled);
      const previousZone = visual?.placement.zone;
      const reveal = visual?.placement.faceDown === true && !placement.faceDown;
      const movedToTable = previousZone === "hand" && placement.zone === "table";
      if (!visual) {
        visual = new CardVisual(placement, this.backTexture);
        this.cards.set(placement.card.id, visual);
        this.scene.add(visual.root);
      } else visual.applyAppearance(placement);
      visual.retiringAt = 0;
      visual.moveTo(placement.position, placement.angle, time, {
        duration: reducedMotion ? 0.01 : movedToTable ? 0.55 : 0.42,
        delay: fresh && newGame ? placement.index * 0.055 : 0,
        arc: fresh ? 0.7 : movedToTable ? 0.6 : previousZone !== placement.zone ? 0.35 : 0.08,
        flip: (fresh && !placement.faceDown) || collapsed || reveal
      });
      this.busyUntil = Math.max(this.busyUntil, visual.busyUntil);
      if (!fresh && (collapsed || movedToTable))
        this.effects.pulse(placement.position, collapsed ? 0x9b9cff : 0x5db9d8, collapsed);
    }
    for (const [id, visual] of this.cards) {
      if (live.has(id) || visual.retiringAt) continue;
      visual.target = null;
      visual.placement.selected = false;
      visual.moveTo(DISCARD_POSITION, 0, time, { duration: 0.4, arc: 0.3 });
      visual.retiringAt = time + 0.45;
    }
  }

  update(time: number, delta: number, hovered: PickTarget | null, focused: PickTarget | null, reducedMotion: boolean) {
    for (const [id, card] of this.cards) {
      if (card.retiringAt && time >= card.retiringAt) {
        card.dispose();
        this.cards.delete(id);
        continue;
      }
      card.update(time, delta, sameTarget(card.target, hovered) || sameTarget(card.target, focused), reducedMotion);
    }
  }
  pulseSelected() {
    const selected = this.selectedId ? this.cards.get(this.selectedId) : null;
    if (selected) this.effects.pulse(selected.root.position, 0x9b9cff, true);
  }
  pickables(): Pickable[] {
    return [...this.cards.values()].flatMap((card) =>
      card.target ? [{ object: card.body, target: card.target }] : []
    );
  }
  project(camera: THREE.Camera, width: number, height: number) {
    return [...this.cards.values()].flatMap((card) =>
      card.target
        ? [projectTarget(card.root, card.target, card.placement.label, camera, width, height, card.placement.selected)]
        : []
    );
  }
  dispose() {
    this.cards.forEach((card) => card.dispose());
    this.cards.clear();
  }
}
