import { createStore } from "zustand/vanilla";
import { chooseComputerMove } from "../engine/game/computer";
import { applyCardAction } from "../engine/game/session/card-actions";
import { canSpendAction, isTurn } from "../engine/game/session/helpers";
import { applyQuantumAction } from "../engine/game/session/quantum-actions";
import {
  clearSelection,
  selectHandCard,
  selectTableCards,
  toggleHandCard,
  toggleTableCard
} from "../engine/game/session/selection-actions";
import { attackSelection, discardSelection } from "../engine/game/session/table-actions";
import { advanceTurn, initialGameState, startSession } from "../engine/game/session/turn-actions";
import type { GameStore } from "../engine/game/session/types";

export type {
  GameStore,
  GamePhase,
  GameLogEntry,
  QuantumOperationRecord,
  QuantumSnapshot
} from "../engine/game/session/types";

/** Zustand publishes domain commands; neither game rules nor numerical operators live here. */
export const gameStore = createStore<GameStore>((set, get) => ({
  ...initialGameState(),
  startGame: (mode = get().mode) => set(startSession(mode, get().gameId + 1)),
  confirmHandoff: () => {
    const state = get();
    if (state.awaitingHandoff && state.phase === "playing") set({ awaitingHandoff: false });
  },
  selectHandCard: (index) => set((state) => selectHandCard(state, index)),
  toggleHandCard: (index) => set((state) => toggleHandCard(state, index)),
  toggleTableCard: (index) => set((state) => toggleTableCard(state, index)),
  selectTableCards: (indices) => set((state) => selectTableCards(state, indices)),
  clearSelection: () => set((state) => clearSelection(state)),
  discardSelected: () => set((state) => discardSelection(state)),
  attackSelected: () => set((state) => attackSelection(state)),
  playCard: (handIndex, slotIndex) =>
    set((state) =>
      canSpendAction(state) && !state.players[state.activePlayerId].table[slotIndex]
        ? applyCardAction(state, handIndex, slotIndex)
        : state
    ),
  playSelectedToSlot: (slotIndex) => {
    const state = get();
    if (state.selectedHandIndices.length === 1 && state.selectedHandIndex !== null)
      state.playCard(state.selectedHandIndex, slotIndex);
  },
  replaceSlot: (handIndex, slotIndex) =>
    set((state) =>
      canSpendAction(state) && state.players[state.activePlayerId].table[slotIndex]
        ? applyCardAction(state, handIndex, slotIndex)
        : state
    ),
  discardCard: (handIndex) => set((state) => (canSpendAction(state) ? applyCardAction(state, handIndex, null) : state)),
  shiftPhase: () => set((state) => applyQuantumAction(state, "shiftPhase")),
  evolve: () => set((state) => applyQuantumAction(state, "evolve")),
  endTurn: () => set((state) => (isTurn(state) ? advanceTurn(state) : state)),
  performComputerAction: (gameId, turn) =>
    set((state) => {
      if (state.gameId !== gameId || state.turn !== turn || !isTurn(state, true)) return state;
      if (!canSpendAction(state, true)) return advanceTurn(state);
      const move = chooseComputerMove(state.players[state.activePlayerId]);
      if (!move) return advanceTurn(state);
      if (move.type === "attack")
        return attackSelection(
          { ...state, selectedHandIndex: null, selectedHandIndices: [], selectedTableIndices: move.indices },
          true
        );
      if (move.type === "discardTable")
        return discardSelection(
          { ...state, selectedHandIndex: null, selectedHandIndices: [], selectedTableIndices: move.indices },
          true
        );
      return applyCardAction(state, move.handIndex, move.type === "play" ? move.slotIndex : null);
    })
}));
