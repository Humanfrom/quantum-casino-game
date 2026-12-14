import type { TableSlot } from "../player";
import type { QuantumCard } from "../quantum-card";
import { TABLE_SIZE } from "../rules";
import { addLog, cardName, clearedSelection, clonePlayers, logResult, resolveResult, scoreTable } from "./helpers";
import { recordOperation } from "./operation-history";
import type { GamePatch, GameState } from "./types";

const collapseLinkedCards = (sharedState: QuantumCard["state"], groups: TableSlot[][]) => {
  if (!sharedState) return;
  for (const cards of groups) {
    for (const card of cards) {
      if (card?.state === sharedState && card.isEntangled) card.collapse();
    }
  }
};

/** A null slot means discard. Turn and action-budget guards belong to the command adapter. */
export const applyCardAction = (state: GameState, handIndex: number, slotIndex: number | null): GamePatch => {
  const player = state.players[state.activePlayerId];
  const card = player.hand[handIndex];
  if (!Number.isInteger(handIndex) || !card) return state;
  if (slotIndex !== null && (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= TABLE_SIZE)) return state;

  const players = clonePlayers(state.players);
  const nextPlayer = players[state.activePlayerId];
  const discard = [...state.discard];
  let quantumHistory = state.quantumHistory;
  let message: string;

  if (slotIndex === null) {
    discard.unshift(card);
    message = `${player.name}: ${cardName(card)} отправлена в сброс.`;
  } else {
    const wasEntangled = card.isEntangled;
    const sharedState = card.state;
    const before = wasEntangled ? sharedState?.snapshot() : undefined;
    if (!card.collapse()) return { log: addLog(state.log, "Коллапс карты не удался.") };
    const replaced = nextPlayer.table[slotIndex];
    if (replaced) discard.unshift(replaced);
    nextPlayer.table[slotIndex] = card;
    collapseLinkedCards(sharedState, [
      ...players.flatMap((current) => [current.hand, current.table]),
      state.deck?.cards ?? [],
      discard
    ]);
    if (before && sharedState)
      quantumHistory = recordOperation(state, card, "measure", 0, before, sharedState.snapshot());
    nextPlayer.score = scoreTable(nextPlayer.table);
    message = replaced
      ? `${player.name}: ${cardName(replaced)} заменена на ${cardName(card)} в поле ${slotIndex + 1}.`
      : `${player.name}: ${cardName(card)} выложена на поле ${slotIndex + 1}.`;
    if (wasEntangled) message += " Связанные карты обоих игроков сколлапсировали.";
  }

  nextPlayer.hand.splice(handIndex, 1);
  const result = resolveResult(state.deck, players);
  return {
    players,
    discard,
    quantumHistory,
    ...clearedSelection(),
    actionsLeft: state.actionsLeft - 1,
    ...result,
    log: logResult(addLog(state.log, message), result, players)
  };
};
