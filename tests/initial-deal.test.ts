import { describe, expect, it } from "vitest";
import { Deck } from "../src/engine/game/deck";
import type { Players } from "../src/engine/game/player";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { createPlayer } from "../src/engine/game/session/helpers";
import { dealInitialHands } from "../src/engine/game/session/initial-deal";
import { State } from "../src/engine/math/state";

const fixture = () => {
  const cards = new Deck({}).make();
  const candidates = cards.splice(0, 2);
  const state = new State(2);
  return {
    state,
    quantum: candidates.map((_, index) => new QuantumCard(candidates, true, state, index)),
    classical: cards.map((card) => new QuantumCard([card]))
  };
};

const players = (): Players => [createPlayer(0), createPlayer(1, true)];

describe("initial educational deal", () => {
  it("gives both observers a quantum card even when the first ten draws are classical", () => {
    const { state, quantum, classical } = fixture();
    const deck = new Deck({ cards: [...quantum, ...classical] });
    const originalIds = deck.cards.map((card) => card.id);
    const observers = players();
    dealInitialHands(deck, observers);
    expect(observers.map((player) => player.hand.length)).toEqual([5, 5]);
    expect(observers.every((player) => player.hand.some((card) => card.isEntangled))).toBe(true);
    expect(deck.cards).toHaveLength(42);
    const allIds = [...deck.cards, ...observers.flatMap((player) => player.hand)].map((card) => card.id);
    expect(new Set(allIds).size).toBe(52);
    expect([...allIds].sort()).toEqual([...originalIds].sort());
    expect(state.collapsed).toBe(false);
  });

  it("preserves the shuffled draw order when both hands already contain a quantum card", () => {
    const { quantum, classical } = fixture();
    const tail = [quantum[0], ...classical.slice(0, 4), quantum[1], ...classical.slice(4, 8)];
    const deck = new Deck({ cards: [...classical.slice(8), ...tail] });
    const observers = players();
    dealInitialHands(deck, observers);
    expect(observers[0].hand).toEqual(tail.slice(5).reverse());
    expect(observers[1].hand).toEqual(tail.slice(0, 5).reverse());
    expect(deck.cards).toEqual(classical.slice(8));
  });

  it("shares access fairly when a sparse deck deals both quantum cards to one observer", () => {
    const { quantum, classical } = fixture();
    const deck = new Deck({ cards: [...classical.slice(3), ...classical.slice(0, 3), ...quantum] });
    const observers = players();
    dealInitialHands(deck, observers);
    expect(observers.map((player) => player.hand.filter((card) => card.isEntangled).length)).toEqual([1, 1]);
    expect(observers.map((player) => player.hand.length)).toEqual([5, 5]);
    expect(deck.cards).toHaveLength(42);
    expect(new Set([...deck.cards, ...observers.flatMap((player) => player.hand)].map((card) => card.id)).size).toBe(
      52
    );
  });
});
