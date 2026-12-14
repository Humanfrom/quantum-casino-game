import { findAttacks } from "./attacks";
import type { Card } from "./card";
import type { PlayerState } from "./player";
import { evaluatePokerHand } from "./scoring";

export type ComputerMove =
  | { type: "play"; handIndex: number; slotIndex: number }
  | { type: "discard"; handIndex: number }
  | { type: "attack"; indices: number[] }
  | { type: "discardTable"; indices: number[] };

// Small bonuses help build a combination when several moves have the same score.
const tableValue = (cards: Card[]): number => {
  const ranks = new Map<number, number>();
  const suits = new Map<string, number>();

  for (const card of cards) {
    ranks.set(card.getValue(), (ranks.get(card.getValue()) ?? 0) + 1);
    suits.set(card.suit, (suits.get(card.suit) ?? 0) + 1);
  }

  const matchingRanks = [...ranks.values()].reduce((sum, count) => sum + count * (count - 1), 0);
  const matchingSuits = Math.max(0, ...suits.values());
  const highCards = cards.reduce((sum, card) => sum + card.getValue(), 0);

  return evaluatePokerHand(cards).points * 100 + matchingRanks * 3 + matchingSuits * 2 + highCards / 100;
};

export const chooseComputerMove = (player: PlayerState): ComputerMove | null => {
  const attack = findAttacks(player.table)[0];
  if (attack) return { type: "attack", indices: attack.indices };
  if (player.hand.length === 0) {
    const indices = player.table.flatMap((card, index) => (card ? [index] : []));
    return indices.length ? { type: "discardTable", indices } : null;
  }

  const emptySlots = player.table.flatMap((card, index) => (card ? [] : [index]));
  const slots = emptySlots.length ? emptySlots : player.table.map((_, index) => index);
  const currentCards = player.table.flatMap((card) => (card ? card.cards : []));
  const currentValue = tableValue(currentCards);
  let bestMove: ComputerMove | null = null;
  let bestValue = -Infinity;
  let discardIndex = 0;
  let lowestPotential = Infinity;

  for (const [handIndex, card] of player.hand.entries()) {
    const probabilities = card.getProbabilities();
    let potential = -Infinity;

    for (const slotIndex of slots) {
      // Use the advertised possibilities without measuring the card or
      // inspecting the opponent's hand or the shared deck.
      const expectedValue = card.cards.reduce((sum, candidate, index) => {
        const nextCards = player.table.flatMap((slot, tableIndex) =>
          tableIndex === slotIndex ? [candidate] : (slot?.cards ?? [])
        );

        return sum + (probabilities[index] ?? 0) * tableValue(nextCards);
      }, 0);

      potential = Math.max(potential, expectedValue);

      if (expectedValue > bestValue) {
        bestValue = expectedValue;
        bestMove = { type: "play", handIndex, slotIndex };
      }
    }

    if (potential < lowestPotential) {
      lowestPotential = potential;
      discardIndex = handIndex;
    }
  }

  if (emptySlots.length || bestValue > currentValue + 0.000001) return bestMove;

  return { type: "discard", handIndex: discardIndex };
};
