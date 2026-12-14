import { selectedAttack } from "../attacks";
import {
  addLog,
  canSpendAction,
  clearedSelection,
  clonePlayers,
  logResult,
  resolveResult,
  scoreTable
} from "./helpers";
import type { GamePatch, GameState } from "./types";

/** Batch removal is atomic and spends one action regardless of selected batch size. */
export function discardSelection(state: GameState, computer = false): GamePatch {
  if (!canSpendAction(state, computer)) return state;
  const handIndices = state.selectedHandIndices;
  const tableIndices = state.selectedTableIndices;
  if ((!handIndices.length && !tableIndices.length) || (handIndices.length && tableIndices.length)) return state;
  const player = state.players[state.activePlayerId];
  if (new Set(handIndices).size !== handIndices.length || new Set(tableIndices).size !== tableIndices.length)
    return state;
  if (
    handIndices.some((i) => !Number.isInteger(i) || !player.hand[i]) ||
    tableIndices.some((i) => !Number.isInteger(i) || !player.table[i])
  )
    return state;
  const players = clonePlayers(state.players);
  const next = players[state.activePlayerId];
  const discarded = [
    ...handIndices.map((index) => next.hand[index]),
    ...tableIndices.map((index) => next.table[index]!)
  ];
  next.hand = next.hand.filter((_, index) => !handIndices.includes(index));
  for (const index of tableIndices) next.table[index] = null;
  next.score = scoreTable(next.table);
  const result = resolveResult(state.deck, players);
  return {
    players,
    discard: [...discarded, ...state.discard],
    ...clearedSelection(),
    actionsLeft: state.actionsLeft - 1,
    ...result,
    log: logResult(
      addLog(
        state.log,
        `${player.name}: в сброс отправлено карт ${discarded.length}${tableIndices.length ? " с поля" : " из руки"}.`
      ),
      result,
      players
    )
  };
}

export function attackSelection(state: GameState, computer = false): GamePatch {
  if (!canSpendAction(state, computer) || state.selectedHandIndices.length) return state;
  const player = state.players[state.activePlayerId];
  const attack = selectedAttack(player.table, state.selectedTableIndices);
  if (!attack) return state;
  const players = clonePlayers(state.players);
  const next = players[state.activePlayerId];
  const spent = attack.indices.map((index) => next.table[index]!);
  attack.indices.forEach((index) => {
    next.table[index] = null;
  });
  next.totalPoints += attack.score.points;
  next.score = scoreTable(next.table);
  const result = resolveResult(state.deck, players);
  return {
    players,
    discard: [...spent, ...state.discard],
    ...clearedSelection(),
    actionsLeft: state.actionsLeft - 1,
    ...result,
    log: logResult(
      addLog(
        state.log,
        `${player.name}: атака «${attack.score.label}», +${attack.score.points} очков. Всего: ${next.totalPoints}.`
      ),
      result,
      players
    )
  };
}
