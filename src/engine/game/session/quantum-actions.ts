import { addLog, canSpendAction, clonePlayers } from "./helpers";
import { recordOperation } from "./operation-history";
import type { GamePatch, GameState } from "./types";

export const applyQuantumAction = (state: GameState, action: "shiftPhase" | "evolve"): GamePatch => {
  if (!canSpendAction(state) || state.selectedHandIndex === null || state.selectedHandIndices.length !== 1)
    return state;
  const player = state.players[state.activePlayerId];
  const card = player.hand[state.selectedHandIndex];
  if (!card?.isEntangled || !card.state || card.state.collapsed) return state;
  const before = card.state.snapshot();
  const parameter = action === "shiftPhase" ? PHASE_ANGLE : EVOLUTION_STEP;
  const applied = action === "shiftPhase" ? card.shiftPhase(parameter) : card.evolve(parameter);
  if (!applied) return state;
  return {
    players: clonePlayers(state.players),
    actionsLeft: state.actionsLeft - 1,
    quantumHistory: recordOperation(state, card, action, parameter, before, card.state.snapshot()),
    log: addLog(
      state.log,
      `${player.name}: ${action === "shiftPhase" ? "фазы общей волновой функции сдвинуты" : "эволюция волновой функции продвинута"}.`
    )
  };
};
import { EVOLUTION_STEP, PHASE_ANGLE } from "../../quantum/model";
