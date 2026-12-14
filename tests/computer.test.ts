import { describe, expect, it, vi } from "vitest";
import { Card } from "../src/engine/game/card";
import { chooseComputerMove } from "../src/engine/game/computer";
import type { PlayerState, TableSlot } from "../src/engine/game/player";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { evaluatePokerHand } from "../src/engine/game/scoring";
import { State } from "../src/engine/math/state";
import type { Rank, Suit } from "../src/types/card.types";

const card = (rank: Rank, suit: Suit = "Hearts") => new QuantumCard([new Card(suit, rank)]);
const player = (hand: QuantumCard[], table: TableSlot[]): PlayerState => ({
  id: 1,
  name: "Компьютер",
  isComputer: true,
  totalPoints: 0,
  hand,
  table,
  score: evaluatePokerHand(table.flatMap((slot) => slot?.cards ?? []))
});

describe("computer strategy", () => {
  it("prefers a pair to an unrelated higher card", () => {
    const move = chooseComputerMove(
      player([card("King"), card("Two", "Spades")], [card("Two"), null, null, null, null])
    );
    expect(move).toEqual({ type: "play", handIndex: 1, slotIndex: 1 });
  });

  it("replaces the card that breaks a flush", () => {
    const move = chooseComputerMove(
      player([card("King")], [card("Two"), card("Five"), card("Seven"), card("Nine"), card("Jack", "Clubs")])
    );
    expect(move).toEqual({ type: "play", handIndex: 0, slotIndex: 4 });
  });

  it("attacks rather than breaking an existing strong combination", () => {
    const move = chooseComputerMove(
      player([card("Three", "Clubs")], [card("Two"), card("Five"), card("Seven"), card("Nine"), card("Jack")])
    );
    expect(move).toEqual({ type: "attack", indices: [0, 1, 2, 3, 4] });
  });

  it("uses probabilities without collapsing or changing a quantum card", () => {
    const state = new State(2);
    const quantum = new QuantumCard([new Card("Spades", "Two"), new Card("Clubs", "King")], true, state);
    vi.spyOn(quantum, "getProbabilities").mockReturnValue([0.99, 0.01]);
    const before = state.getProbabilities();
    const move = chooseComputerMove(player([card("Ace"), quantum], [card("Two"), null, null, null, null]));
    expect(move).toEqual({ type: "play", handIndex: 1, slotIndex: 1 });
    expect(state.collapsed).toBe(false);
    expect(state.getProbabilities()).toEqual(before);
    expect(quantum.cards).toHaveLength(2);
  });

  it("passes when its hand is empty", () => {
    expect(chooseComputerMove(player([], [null, null, null, null, null]))).toBeNull();
  });
});
