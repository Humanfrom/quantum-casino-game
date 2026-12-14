import { canSpendAction, clearedSelection, isTurn } from "./helpers";
import type { GamePatch, GameState } from "./types";

export function selectHandCard(state: GameState, index: number | null): GamePatch {
  if (!canSpendAction(state)) return state;
  if (index === null) return clearedSelection();
  if (!Number.isInteger(index) || !state.players[state.activePlayerId].hand[index]) return state;
  return { selectedHandIndex: index, selectedHandIndices: [index], selectedTableIndices: [] };
}

export function toggleHandCard(state: GameState, index: number): GamePatch {
  if (!canSpendAction(state) || !Number.isInteger(index) || !state.players[state.activePlayerId].hand[index])
    return state;
  const indices = state.selectedHandIndices.includes(index)
    ? state.selectedHandIndices.filter((selected) => selected !== index)
    : [...state.selectedHandIndices, index].sort((a, b) => a - b);
  return {
    selectedHandIndices: indices,
    selectedHandIndex: indices.length === 1 ? indices[0] : null,
    selectedTableIndices: []
  };
}

export function selectTableCards(state: GameState, indices: number[]): GamePatch {
  if (!canSpendAction(state)) return state;
  const table = state.players[state.activePlayerId].table;
  if (new Set(indices).size !== indices.length || indices.some((index) => !Number.isInteger(index) || !table[index]))
    return state;
  return { ...clearedSelection(), selectedTableIndices: [...indices].sort((a, b) => a - b) };
}

export function toggleTableCard(state: GameState, index: number): GamePatch {
  const indices = state.selectedTableIndices.includes(index)
    ? state.selectedTableIndices.filter((selected) => selected !== index)
    : [...state.selectedTableIndices, index];
  return selectTableCards(state, indices);
}

export function clearSelection(state: GameState): GamePatch {
  return isTurn(state) ? clearedSelection() : state;
}
