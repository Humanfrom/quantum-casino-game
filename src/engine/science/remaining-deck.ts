import type { GameStore } from "../../stores/game";
import { allCarriers, cardLabel, knownGroups, observedHand } from "./catalog";

export type RemainingDeckCard = {
  id: string;
  label: string;
  status: "owned" | "public" | "linked" | "unknown";
  owned: boolean;
  measured: boolean;
  groupId: string | null;
  outcomes?: { label: string; probability: number }[];
};

export type RemainingDeckGroup = {
  id: string;
  memberIds: string[];
  ownedIds: string[];
};

export type RemainingDeckView = {
  cards: RemainingDeckCard[];
  groups: RemainingDeckGroup[];
  remainingCount: number;
  drawCount: number;
  discardedCount: number;
};

/**
 * All carriers still in play, not the draw pile's private order or hidden locations.
 * A group becomes inspectable only through a carrier in the observer's own hand.
 */
export function buildRemainingDeck(state: GameStore): RemainingDeckView {
  const discarded = new Set(state.discard.map((card) => card.id));
  const owned = new Set(observedHand(state).map((card) => card.id));
  const publicIds = new Set(
    state.awaitingHandoff
      ? []
      : state.players.flatMap((player) =>
          player.table.filter((card) => card && !card.isEntangled).map((card) => card!.id)
        )
  );
  const known = knownGroups(state);
  const groups: RemainingDeckGroup[] = known.map((group) => ({
    id: group.id,
    memberIds: group.members.filter((member) => !discarded.has(member.id)).map((member) => member.id),
    ownedIds: group.members
      .filter((member) => owned.has(member.id) && !discarded.has(member.id))
      .map((member) => member.id)
  }));
  const groupByMember = new Map(groups.flatMap((group) => group.memberIds.map((id) => [id, group.id] as const)));
  const remaining = allCarriers(state)
    .filter((card) => !discarded.has(card.id))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  const cards: RemainingDeckCard[] = remaining.map((card) => {
    const isOwned = owned.has(card.id);
    const isPublic = publicIds.has(card.id);
    const groupId = groupByMember.get(card.id) ?? null;
    const visible = isOwned || isPublic || groupId !== null;
    const measured = visible && !card.isEntangled;
    const row: RemainingDeckCard = {
      id: card.id,
      label: visible ? (measured ? cardLabel(card.cards[0]) : "Связана - Ψ") : "Неизвестно",
      status: isOwned ? "owned" : isPublic ? "public" : groupId ? "linked" : "unknown",
      owned: isOwned,
      measured,
      groupId
    };
    if (visible) {
      const probabilities = card.getProbabilities();
      row.outcomes = card.cards.map((candidate, index) => ({
        label: cardLabel(candidate),
        probability: probabilities[index] ?? 0
      }));
    }
    return row;
  });
  return {
    cards,
    groups,
    remainingCount: cards.length,
    drawCount: state.deck?.cards.length ?? 0,
    discardedCount: state.discard.length
  };
}
