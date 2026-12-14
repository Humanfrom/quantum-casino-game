import type { Deck } from "../deck";
import type { Players } from "../player";
import { drawUpToHandSize } from "./helpers";

/** Both observers start with access to the science tools, without revealing or duplicating cards. */
export const dealInitialHands = (deck: Deck, players: Players): void => {
  players.forEach((player) => drawUpToHandSize(deck, player.hand));
  for (const player of players) {
    if (player.hand.some((card) => card.isEntangled) || player.hand.length === 0) continue;
    // With a sparse custom deck, both quantum cards may have landed in one hand.
    const donor = deck.cards.some((card) => card.isEntangled)
      ? deck.cards
      : players.find((other) => other !== player && other.hand.filter((card) => card.isEntangled).length > 1)?.hand;
    if (!donor) continue;
    const quantumIndex = donor.findIndex((card) => card.isEntangled);
    const handIndex = player.hand.length - 1;
    const replacement = donor[quantumIndex];
    donor[quantumIndex] = player.hand[handIndex];
    player.hand[handIndex] = replacement;
  }
};
