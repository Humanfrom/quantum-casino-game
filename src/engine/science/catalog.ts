import { CARD_ICONS, CARD_RANKS_STR, RANKS, SUITS } from "../../constants/card.constants";
import type { Card } from "../game/card";
import type { QuantumCard } from "../game/quantum-card";
import type { GameStore } from "../../stores/game";

export const cardLabel = (card: Card) => `${CARD_RANKS_STR[card.rank]}${CARD_ICONS[card.suit]}`;
export const observerId = (state: GameStore) => (state.mode === "computer" ? 0 : state.activePlayerId);
export const observedHand = (state: GameStore) => (state.awaitingHandoff ? [] : state.players[observerId(state)].hand);
export const allCarriers = (state: GameStore) => [
  ...state.players.flatMap((player) => [
    ...player.hand,
    ...player.table.filter((card): card is QuantumCard => card !== null)
  ]),
  ...(state.deck?.cards ?? []),
  ...state.discard
];

export type KnownGroup = { id: string; anchor: QuantumCard; members: QuantumCard[]; owned: Set<string> };
export const knownGroups = (state: GameStore): KnownGroup[] => {
  const hand = observedHand(state);
  const states = [
    ...new Set(
      hand.filter((card) => card.isEntangled && card.state && !card.state.collapsed).map((card) => card.state!)
    )
  ];
  const carriers = allCarriers(state);
  return states.map((shared) => {
    const members = carriers.filter((card) => card.state === shared).sort((a, b) => a.index - b.index);
    return {
      id: `G-${members[0].id.replace("qc-", "").padStart(3, "0")}`,
      anchor: hand.find((card) => card.state === shared)!,
      members,
      owned: new Set(hand.map((card) => card.id))
    };
  });
};

export type CatalogEntry = {
  key: string;
  label: string;
  suit: string;
  rank: string;
  status: "owned" | "public" | "linked" | "unknown";
  group: string | null;
};
export const buildCatalog = (state: GameStore): CatalogEntry[] => {
  const own = observedHand(state);
  const publicCards = state.awaitingHandoff
    ? []
    : [
        ...state.players.flatMap((player) => player.table.filter((card): card is QuantumCard => card !== null)),
        ...state.discard
      ];
  const groups = knownGroups(state);
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => {
      const matches = (card: Card) => card.rank === rank && card.suit === suit;
      const owned = own.some((card) => !card.isEntangled && card.cards.some(matches));
      const measured = publicCards.some((card) => !card.isEntangled && card.cards.some(matches));
      const group = groups.find((group) => group.anchor.cards.some(matches));
      return {
        key: `${suit}-${rank}`,
        label: `${CARD_RANKS_STR[rank]}${CARD_ICONS[suit]}`,
        rank,
        suit,
        status: owned ? "owned" : measured ? "public" : group ? "linked" : "unknown",
        group: group?.id ?? null
      };
    })
  );
};
