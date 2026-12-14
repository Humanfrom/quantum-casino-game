import { CasinoScene } from "../scene/CasinoScene";
import { gameStore, type GameStore } from "../stores/game";
import { GameHud, type HudAction } from "../ui/GameHud";
import { Soundscape } from "./Soundscape";
import { HumanCommands } from "./HumanCommands";
import { KeyboardInput } from "./KeyboardInput";

export class CasinoGame {
  private scene: CasinoScene | null = null;
  private readonly hud: GameHud;
  private readonly sound = new Soundscape();
  private readonly commands = new HumanCommands(
    () => !this.scene || this.scene.busy || this.hud.modalOpen,
    () => this.scene?.pulseSelected()
  );
  private readonly abort = new AbortController();
  private unsubscribe: (() => void) | null = null;
  private lastFrame = 0;
  private nextComputerAction = Infinity;
  private lastBusy = true;
  private effectsEnabled = true;
  private disposed = false;

  constructor(root: HTMLElement) {
    this.hud = new GameHud(root, {
      action: (action) => this.handleAction(action),
      pick: (target) => (target.kind === "deck" ? this.hud.openDeck() : this.commands.pick(target)),
      focus: (target) => this.scene?.setFocused(target),
      selectAttack: (indices) => {
        this.commands.selectTable(indices);
      },
      view: (view) => this.scene?.setView(view),
      select: (index) => {
        this.commands.select(index);
      }
    });
    try {
      this.scene = new CasinoScene(this.hud.stage, {
        pick: (target) => (target.kind === "deck" ? this.hud.openDeck() : this.commands.pick(target)),
        contextLost: () => this.hud.showError()
      });
    } catch (error) {
      console.error(error);
      this.hud.showError();
      return;
    }
    this.unsubscribe = gameStore.subscribe((state, previous) => this.onStateChange(state, previous));
    gameStore.getState().startGame();
    new KeyboardInput(
      this.commands,
      () => gameStore.getState().activePlayerId,
      () => this.hud.modalOpen,
      this.abort.signal
    );
    this.scene.renderer.setAnimationLoop((time) => this.frame(time));
  }

  private onStateChange(state: GameStore, previous: GameStore) {
    if (!this.scene || this.disposed) return;
    this.scene.sync(state);
    this.hud.update(state, this.scene.busy);
    this.nextComputerAction =
      state.phase === "playing" && state.players[state.activePlayerId].isComputer ? this.scene.time + 0.8 : Infinity;
    if (state.gameId !== previous.gameId) this.sound.play("deal");
    else if (state.phase !== "playing" && previous.phase === "playing") this.sound.play("win");
    else if (state.turn !== previous.turn) this.sound.play("turn");
    else if (state.actionsLeft < previous.actionsLeft)
      this.sound.play(
        state.selectedHandIndex !== null || state.log[0]?.text.includes("сколлапсировали") ? "quantum" : "deal"
      );
    else if (state.selectedHandIndex !== null && state.selectedHandIndex !== previous.selectedHandIndex)
      this.sound.play("select");
  }

  private frame(timestamp: number) {
    if (!this.scene || this.disposed) return;
    const delta = this.lastFrame === 0 ? 1 / 60 : Math.min(0.05, Math.max(0, (timestamp - this.lastFrame) / 1000));
    this.lastFrame = timestamp;
    if (document.hidden) return;
    this.scene.render(delta);
    const state = gameStore.getState();
    const busy = this.scene.busy;
    if (busy !== this.lastBusy) {
      this.lastBusy = busy;
      this.hud.update(state, busy);
    }
    this.hud.projectTargets(this.scene.screenTargets(), busy);
    if (!busy && !this.hud.modalOpen && this.scene.time >= this.nextComputerAction) {
      this.nextComputerAction = Infinity;
      state.performComputerAction(state.gameId, state.turn);
    }
  }

  private handleAction(action: HudAction) {
    if (action === "newGame") {
      gameStore.getState().startGame(this.hud.selectedMode);
      return;
    }
    if (action === "sound") {
      void this.sound
        .toggle()
        .then((enabled) => this.hud.setSound(enabled))
        .catch(() => this.hud.setSound(false));
      return;
    }
    if (action === "effects") {
      this.effectsEnabled = !this.effectsEnabled;
      this.scene?.setEffects(this.effectsEnabled);
      this.hud.setEffects(this.effectsEnabled);
      return;
    }
    if (action === "handoff") {
      gameStore.getState().confirmHandoff();
      return;
    }
    this.commands.act(action);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.unsubscribe?.();
    this.abort.abort();
    this.scene?.dispose();
    this.sound.dispose();
    this.hud.dispose();
  }
}
