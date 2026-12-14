import type { GameMode } from "../engine/game/player";
import { DeckDrawer } from "./deck/DeckDrawer";
import { renderAttackOptions } from "./components/attack-options";
import type { CameraView, ScreenTarget } from "../scene/CasinoScene";
import type { PickTarget } from "../scene/layout";
import type { GameStore } from "../stores/game";
import { Dialogs } from "./components/dialogs";
import { renderGameStatus } from "./components/game-status";
import { ProjectedTargets } from "./components/projected-targets";
import { shellMarkup } from "./components/shell";
import { element } from "./dom";
import { icon } from "./icons";
import { scienceIsOpen, setScienceOpen } from "./components/science-visibility";
import { SciencePanel } from "./science/SciencePanel";

export type HudAction =
  | "newGame"
  | "endTurn"
  | "phase"
  | "evolve"
  | "discard"
  | "handoff"
  | "sound"
  | "effects"
  | "attack"
  | "clearSelection";
type Callbacks = {
  action: (action: HudAction) => void;
  pick: (target: PickTarget) => void;
  focus: (target: PickTarget | null) => void;
  select: (index: number) => void;
  selectAttack: (indices: number[]) => void;
  view: (view: CameraView) => void;
};

/** Composes independent views. No game rules or numerical calculations live here. */
export class GameHud {
  readonly stage: HTMLElement;
  private readonly abort = new AbortController();
  private readonly science: SciencePanel;
  private readonly dialogs: Dialogs;
  private readonly deck: DeckDrawer;
  private readonly selectAttack: (indices: number[]) => void;
  private readonly targets: ProjectedTargets;
  private lastTurn = -1;
  constructor(
    private readonly root: HTMLElement,
    callbacks: Callbacks
  ) {
    root.innerHTML = shellMarkup();
    this.stage = element(root, "scene-stage");
    this.selectAttack = callbacks.selectAttack;
    this.deck = new DeckDrawer(element<HTMLDialogElement>(root, "deck-drawer"), (id) => {
      this.science.inspect(id);
      setScienceOpen(root, true);
    });
    this.science = new SciencePanel(element(root, "science-panel"), {
      select: callbacks.select,
      apply: (action) => callbacks.action(action === "shiftPhase" ? "phase" : "evolve"),
      openDeck: () => this.openDeck()
    });
    this.dialogs = new Dialogs(root, this.abort.signal);
    this.targets = new ProjectedTargets(
      element(root, "scene-targets"),
      callbacks.pick,
      callbacks.focus,
      this.abort.signal
    );
    root.addEventListener(
      "click",
      (event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>("button");
        if (!button || button.disabled) return;
        if (button.hasAttribute("data-open-deck")) this.openDeck();
        if (button.dataset.view) {
          callbacks.view(button.dataset.view as CameraView);
          for (const control of root.querySelectorAll("[data-view]"))
            control.setAttribute("aria-pressed", String(control === button));
        }
        if (button.dataset.action) callbacks.action(button.dataset.action as HudAction);
        if (button.dataset.close) this.dialogs.close(button.dataset.close);
        if (button.dataset.dialog) this.dialogs.show(button.dataset.dialog);
        if (button.id === "science-toggle") {
          setScienceOpen(root, !scienceIsOpen(root));
        }
      },
      { signal: this.abort.signal }
    );
    element(root, "science-toggle").setAttribute("aria-expanded", String(scienceIsOpen(root)));
    for (const [id, action] of [
      ["phase-button", "shiftPhase"],
      ["evolve-button", "evolve"]
    ] as const) {
      const button = element(root, id);
      button.addEventListener("pointerenter", () => this.science.preview(action, true), { signal: this.abort.signal });
      button.addEventListener("focus", () => this.science.preview(action, true), { signal: this.abort.signal });
    }
  }
  get selectedMode(): GameMode {
    return element<HTMLSelectElement>(this.root, "game-mode").value as GameMode;
  }
  get modalOpen() {
    return this.dialogs.open;
  }
  update(state: GameStore, busy: boolean) {
    renderGameStatus(this.root, state, busy);
    this.science.update(state, busy);
    this.dialogs.update(state);
    this.deck.update(state);
    renderAttackOptions(this.root, state, busy, this.selectAttack);
    if (this.lastTurn !== state.turn) {
      this.lastTurn = state.turn;
      const toast = element(this.root, "turn-toast");
      toast.textContent = state.players[state.activePlayerId].name;
      toast.classList.remove("is-visible");
      void toast.offsetWidth;
      toast.classList.add("is-visible");
    }
  }
  openDeck() {
    this.deck.open();
  }

  projectTargets(targets: ScreenTarget[], busy: boolean) {
    this.targets.update(targets, busy);
  }
  setSound(enabled: boolean) {
    const button = element(this.root, "sound-button");
    button.setAttribute("aria-pressed", String(enabled));
    button.innerHTML = icon(enabled ? "sound" : "muted");
  }
  setEffects(enabled: boolean) {
    element(this.root, "effects-button").setAttribute("aria-pressed", String(enabled));
  }
  showError() {
    const message = document.createElement("div");
    message.className = "render-error";
    message.innerHTML =
      "<h2>Для визуализации нужен WebGL 2</h2><p>Включите аппаратное ускорение браузера и обновите страницу.</p>";
    this.stage.append(message);
  }
  dispose() {
    this.abort.abort();
    this.science.dispose();
    this.deck.dispose();
    this.root.replaceChildren();
  }
}
