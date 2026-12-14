import { canSpendAction, isTurn } from "../engine/game/session/helpers";
import type { PickTarget } from "../scene/layout";
import { gameStore } from "../stores/game";

export type HumanAction = "endTurn" | "discard" | "phase" | "evolve" | "attack" | "clearSelection";

/** One guarded entry point for intentional gameplay changes from every input surface. */
export class HumanCommands {
  constructor(
    private readonly blocked: () => boolean,
    private readonly quantumApplied: () => void
  ) {}

  /** Science-panel Apply selects directly; unlike clicking a card, this never toggles it off. */
  select(index: number | null): boolean {
    const state = gameStore.getState();
    if (this.blocked() || !canSpendAction(state)) return false;
    state.selectHandCard(index);
    return gameStore.getState().selectedHandIndex === index;
  }

  selectTable(indices: number[]): boolean {
    const state = gameStore.getState();
    if (this.blocked() || !canSpendAction(state)) return false;
    state.selectTableCards(indices);
    const selected = gameStore.getState().selectedTableIndices;
    return selected.length === indices.length && indices.every((index) => selected.includes(index));
  }

  pick(target: PickTarget): void {
    if (target.kind === "deck") return;
    const state = gameStore.getState();
    if (this.blocked() || !canSpendAction(state) || state.activePlayerId !== target.playerId) return;
    if (target.kind === "hand") {
      state.toggleHandCard(target.index);
    } else if (state.selectedHandIndices.length === 1 && state.selectedHandIndex !== null) {
      if (state.players[state.activePlayerId].table[target.index])
        state.replaceSlot(state.selectedHandIndex, target.index);
      else state.playSelectedToSlot(target.index);
    } else if (state.players[state.activePlayerId].table[target.index]) {
      state.toggleTableCard(target.index);
    }
  }

  act(action: HumanAction): boolean {
    const state = gameStore.getState();
    if (
      this.blocked() ||
      !isTurn(state) ||
      (action !== "endTurn" && action !== "clearSelection" && !canSpendAction(state))
    )
      return false;
    if (action === "endTurn") state.endTurn();
    else if (action === "discard") state.discardSelected();
    else if (action === "attack") state.attackSelected();
    else if (action === "clearSelection") state.clearSelection();
    else if (action === "phase") state.shiftPhase();
    else if (action === "evolve") state.evolve();
    const next = gameStore.getState();
    if ((action === "phase" || action === "evolve") && next.actionsLeft < state.actionsLeft) this.quantumApplied();
    return next !== state;
  }
}
