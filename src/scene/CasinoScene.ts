import type { GameStore } from "../stores/game";
import { Effects } from "./Effects";
import type { PickTarget } from "./layout";
import { createBackTexture } from "./textures";
import { makeTable } from "./table";
import { RenderSurface } from "./runtime/RenderSurface";
import { CardCollection } from "./runtime/CardCollection";
import { SlotLayer } from "./runtime/SlotLayer";
import { EntanglementLinks } from "./runtime/EntanglementLinks";
import { SceneInput } from "./runtime/SceneInput";
import { DeckAccess } from "./runtime/DeckAccess";
import type { CameraView } from "./runtime/camera-views";
import { disposeObjects } from "./runtime/dispose";

export type { CameraView } from "./runtime/camera-views";
export type { ScreenTarget } from "./runtime/projection";
type Callbacks = { pick: (target: PickTarget) => void; contextLost: () => void };

/** Scene composition root. Each owned component has a distinct lifecycle and responsibility. */
export class CasinoScene {
  private readonly surface: RenderSurface;
  private readonly collection: CardCollection;
  private readonly slots = new SlotLayer();
  private readonly links = new EntanglementLinks();
  private readonly input: SceneInput;
  private readonly deckAccess = new DeckAccess();
  private readonly backTexture = createBackTexture();
  private readonly workplane = makeTable(this.backTexture);
  readonly effects = new Effects();
  time = 0;
  private previousPhase: GameStore["phase"] = "idle";

  constructor(container: HTMLElement, callbacks: Callbacks) {
    this.surface = new RenderSurface(container, callbacks.contextLost);
    this.collection = new CardCollection(this.scene, this.backTexture, this.effects);
    this.scene.add(this.workplane.group, this.slots.root, this.links.root, this.effects.root, this.deckAccess.root);
    this.input = new SceneInput(
      this.renderer.domElement,
      this.camera,
      () => [...this.collection.pickables(), ...this.slots.pickables(), ...this.deckAccess.pickables()],
      () => !this.busy,
      callbacks.pick
    );
  }

  get renderer() {
    return this.surface.renderer;
  }
  get scene() {
    return this.surface.scene;
  }
  get camera() {
    return this.surface.camera;
  }
  get cards() {
    return this.collection.cards;
  }
  get reducedMotion() {
    return this.surface.reducedMotion;
  }
  get busy() {
    return !this.reducedMotion && this.time < this.collection.busyUntil;
  }

  sync(state: GameStore) {
    this.collection.sync(state, this.time, this.reducedMotion);
    this.slots.sync(state);
    // Keep an inspectable source even when all remaining cards are in hands or on the table.
    this.workplane.deckGroup.scale.y = (state.deck?.cards.length ?? 0) > 0 ? 1 : 0.22;
    if (this.previousPhase === "playing" && (state.phase === "won" || state.phase === "finished"))
      this.effects.celebrate(this.time);
    this.previousPhase = state.phase;
  }

  setView(view: CameraView) {
    this.surface.setView(view);
  }

  setEffects(enabled: boolean) {
    this.surface.setEffects(enabled);
    this.effects.enabled = enabled;
    this.links.enabled = enabled;
  }
  setFocused(target: PickTarget | null) {
    this.input.focused = target;
  }
  pulseSelected() {
    this.collection.pulseSelected();
  }

  render(delta: number) {
    this.time += delta;
    this.surface.updateCamera(delta);
    this.input.update();
    this.collection.update(this.time, delta, this.input.hovered, this.input.focused, this.reducedMotion);
    this.slots.update(this.time, this.input.hovered, this.input.focused, this.reducedMotion);
    this.links.update(this.cards);
    this.effects.update(this.time, delta, this.reducedMotion);
    this.scene.updateMatrixWorld();
    this.surface.render(delta);
  }

  screenTargets() {
    const { camera, width, height } = this.surface;
    return [
      ...this.collection.project(camera, width, height),
      ...this.slots.project(camera, width, height),
      ...this.deckAccess.project(camera, width, height)
    ];
  }

  dispose() {
    this.input.dispose();
    this.collection.dispose();
    this.slots.dispose();
    this.links.dispose();
    this.effects.dispose();
    this.deckAccess.dispose();
    disposeObjects(this.workplane.group);
    this.backTexture.dispose();
    this.surface.dispose();
  }
}
