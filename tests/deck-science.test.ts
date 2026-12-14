import { beforeEach, describe, expect, it } from "vitest";
import { Card } from "../src/engine/game/card";
import { Deck, ENTANGLED_CARDS_PER_DECK, ENTANGLEMENT_GROUP_SIZES } from "../src/engine/game/deck";
import type { Players } from "../src/engine/game/player";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { State } from "../src/engine/math/state";
import { knownGroups } from "../src/engine/science/catalog";
import { buildRemainingDeck } from "../src/engine/science/remaining-deck";
import { gameStore } from "../src/stores/game";

const game = () => gameStore.getState();
const classical = (suit: Card["suit"], rank: Card["rank"]) => new QuantumCard([new Card(suit, rank)]);
const group = (candidates: Card[]) => {
  const state = new State(candidates.length);
  return candidates.map((_, index) => new QuantumCard(candidates, true, state, index));
};

const fixture = () => {
  const linked = group([new Card("Hearts", "Two"), new Card("Spades", "Three"), new Card("Clubs", "Four")]);
  const unknown = group([new Card("Diamonds", "Five"), new Card("Hearts", "Six")]);
  const own = classical("Hearts", "Ace");
  const publicCard = classical("Spades", "Queen");
  const hidden = classical("Clubs", "King");
  const hiddenDeck = classical("Diamonds", "Jack");
  const discarded = classical("Clubs", "Nine");
  const players: Players = [
    { ...game().players[0], hand: [linked[0], own], table: [publicCard, null, null, null, null] },
    { ...game().players[1], hand: [linked[1], hidden, unknown[0]], table: [null, null, null, null, null] }
  ];
  gameStore.setState({ players, deck: new Deck({ cards: [unknown[1], hiddenDeck] }), discard: [linked[2], discarded] });
  return { linked, unknown, own, publicCard, hidden, hiddenDeck, discarded };
};

beforeEach(() => game().startGame("computer"));

describe("densely entangled decks", () => {
  it("entangles 50 of 52 carriers with all group sizes from two through seven", () => {
    for (let sample = 0; sample < 12; sample++) {
      const deck = new Deck({ fill: true });
      const entangled = deck.cards.filter((card) => card.isEntangled);
      const groups = [...new Set(entangled.map((card) => card.state!))];
      const sizes = groups.map((state) => entangled.filter((card) => card.state === state).length);
      expect(deck.cards).toHaveLength(52);
      expect(new Set(deck.cards.map((card) => card.id)).size).toBe(52);
      expect(entangled).toHaveLength(ENTANGLED_CARDS_PER_DECK);
      expect(new Set(sizes)).toEqual(new Set(ENTANGLEMENT_GROUP_SIZES));
      expect(sizes.every((size) => size >= 2 && size <= 7)).toBe(true);
    }
  });

  it("still resolves to all 52 unique classical cards without duplicate measurement outcomes", () => {
    const deck = new Deck({ fill: true });
    deck.cards.forEach((card) => expect(card.collapse()).toBe(true));
    const keys = deck.cards.map((card) => `${card.cards[0].suit}-${card.cards[0].rank}`);
    expect(new Set(keys).size).toBe(52);
    expect(deck.cards.every((card) => !card.isEntangled && card.cards.length === 1)).toBe(true);
  });
});

describe("remaining-deck scientific projection", () => {
  it("includes cards in hands and fields as well as the draw pile, excluding every discarded carrier", () => {
    const { linked, discarded } = fixture();
    const view = buildRemainingDeck(game());
    expect(view.remainingCount).toBe(8);
    expect(view.cards).toHaveLength(8);
    expect(view.drawCount).toBe(2);
    expect(view.discardedCount).toBe(2);
    expect(view.cards.some((row) => row.id === linked[2].id || row.id === discarded.id)).toBe(false);
    expect(view.cards.filter((row) => row.status === "owned")).toHaveLength(2);
    expect(view.cards.filter((row) => row.status === "public")).toHaveLength(1);
  });

  it("retains every known in-play link while omitting discarded members only from the drawer", () => {
    const { linked } = fixture();
    const view = buildRemainingDeck(game());
    expect(view.groups).toHaveLength(1);
    expect(view.groups[0].memberIds).toEqual([linked[0].id, linked[1].id]);
    expect(view.groups[0].ownedIds).toEqual([linked[0].id]);
    expect(view.cards.find((row) => row.id === linked[1].id)).toMatchObject({
      status: "linked",
      groupId: view.groups[0].id,
      owned: false,
      measured: false
    });
    expect(view.cards.find((row) => row.id === linked[1].id)?.outcomes).toHaveLength(3);
    expect(knownGroups(game())[0].members).toHaveLength(3);
  });

  it("does not expose hidden card faces, probabilities, group identities, or source locations", () => {
    const { hidden, hiddenDeck, unknown } = fixture();
    const view = buildRemainingDeck(game());
    for (const card of [hidden, hiddenDeck, ...unknown]) {
      const row = view.cards.find((row) => row.id === card.id)!;
      expect(row).toEqual({
        id: card.id,
        label: "Неизвестное состояние",
        status: "unknown",
        owned: false,
        measured: false,
        groupId: null
      });
    }
    expect(JSON.stringify(view)).not.toContain("K♣");
    expect(JSON.stringify(view)).not.toContain("J♦");
    expect(view.groups).toHaveLength(1);
  });

  it("shows observed classical cards with probability one", () => {
    const { own, publicCard } = fixture();
    const view = buildRemainingDeck(game());
    expect(view.cards.find((row) => row.id === own.id)).toMatchObject({
      label: "A♥",
      status: "owned",
      measured: true,
      outcomes: [{ label: "A♥", probability: 1 }]
    });
    expect(view.cards.find((row) => row.id === publicCard.id)).toMatchObject({
      label: "Q♠",
      status: "public",
      measured: true,
      outcomes: [{ label: "Q♠", probability: 1 }]
    });
  });

  it("uses a stable carrier order that does not disclose the draw-pile order", () => {
    fixture();
    const first = buildRemainingDeck(game());
    game().deck!.cards.reverse();
    expect(buildRemainingDeck(game())).toEqual(first);
  });

  it("does not measure or otherwise mutate states during inspection", () => {
    const { linked, unknown } = fixture();
    const states = [linked[0].state!, unknown[0].state!];
    const before = states.map((state) => state.snapshot());
    buildRemainingDeck(game());
    buildRemainingDeck(game());
    expect(states.map((state) => state.snapshot())).toEqual(before);
    expect(states.every((state) => !state.collapsed)).toBe(true);
  });

  it("suppresses all private detail during device handoff", () => {
    fixture();
    gameStore.setState({ mode: "human", activePlayerId: 1, awaitingHandoff: true });
    const view = buildRemainingDeck(game());
    expect(view.groups).toEqual([]);
    expect(view.cards.every((row) => row.status === "unknown" && !row.outcomes && !row.groupId)).toBe(true);
  });

  it("maintains the human observer and ownership while the computer is active", () => {
    const { own, hidden } = fixture();
    gameStore.setState({ activePlayerId: 1 });
    const view = buildRemainingDeck(game());
    expect(view.cards.find((row) => row.id === own.id)?.status).toBe("owned");
    expect(view.cards.find((row) => row.id === hidden.id)?.status).toBe("unknown");
  });
});
