import type { PlayerId } from "../engine/game/player";
import type { HumanCommands, HumanAction } from "./HumanCommands";

const KEY_ACTIONS: Record<string, HumanAction> = { KeyQ: "phase", KeyE: "evolve", KeyA: "attack" };

/** Keyboard policy stays outside the render loop and respects native form/dialog behavior. */
export class KeyboardInput {
  constructor(
    private readonly commands: HumanCommands,
    private readonly activePlayer: () => PlayerId,
    private readonly modalOpen: () => boolean,
    signal: AbortSignal
  ) {
    window.addEventListener("keydown", (event) => this.onKeyDown(event), { signal });
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || this.modalOpen()) return;
    const element = event.target instanceof Element ? event.target : null;
    if (element?.closest("input, select, textarea, [contenteditable=true]")) return;
    if ((event.key === "Enter" || event.key === " ") && element?.closest("button, a")) return;
    const number = event.code.match(/^(?:Digit|Numpad)([1-5])$/);
    if (number) {
      event.preventDefault();
      this.commands.pick({
        kind: event.shiftKey ? "slot" : "hand",
        playerId: this.activePlayer(),
        index: Number(number[1]) - 1
      });
      return;
    }
    const action =
      KEY_ACTIONS[event.code] ??
      (event.key === "Delete" || event.key === "Backspace" ? "discard" : event.key === "Enter" ? "endTurn" : null);
    if (action) {
      event.preventDefault();
      this.commands.act(action);
    } else if (event.key === "Escape") this.commands.act("clearSelection");
  }
}
