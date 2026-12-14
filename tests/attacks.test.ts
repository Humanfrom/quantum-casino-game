import { beforeEach, describe, expect, it } from "vitest";
import { findAttacks, selectedAttack } from "../src/engine/game/attacks";
import { Card } from "../src/engine/game/card";
import { Deck } from "../src/engine/game/deck";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { evaluatePokerHand } from "../src/engine/game/scoring";
import { gameStore } from "../src/stores/game";
import type { Rank, Suit } from "../src/types/card.types";

const card = (rank: Rank, suit: Suit = "Hearts") => new QuantumCard([new Card(suit, rank)]);
const game = () => gameStore.getState();
const prepare = (table: Array<QuantumCard | null>, hand: QuantumCard[] = [card("Three")]) => {
  const state = game();
  gameStore.setState({
    deck: new Deck({ cards: [] }),
    players: [
      { ...state.players[0], table, hand, score: evaluatePokerHand(table.flatMap((slot) => slot?.cards ?? [])) },
      { ...state.players[1], table: [null, null, null, null, null], hand: [card("Two")] }
    ]
  });
};

beforeEach(() => game().startGame("human"));

describe("attack combinations", () => {
  it("enumerates exact subsets and rejects singles or unrelated kickers", () => {
    const table = [card("Ace"), card("Ace", "Clubs"), card("King"), null, null];
    expect(findAttacks(table)).toMatchObject([{ indices: [0, 1], score: { label: "Пара", points: 3 } }]);
    expect(selectedAttack(table, [0])).toBeNull();
    expect(selectedAttack(table, [0, 1, 2])).toBeNull();
    expect(selectedAttack(table, [0, 0])).toBeNull();
    expect(selectedAttack(table, [0, 9])).toBeNull();
  });

  it("finds a full house, three of a kind, two pairs and their smaller valid attacks", () => {
    const table = [card("Ace"), card("Ace", "Clubs"), card("Ace", "Spades"), card("King"), card("King", "Clubs")];
    const attacks = findAttacks(table);
    expect(attacks[0].score.label).toBe("Фулл-хаус");
    expect(attacks.some((attack) => attack.score.label === "Тройка")).toBe(true);
    expect(attacks.some((attack) => attack.score.label === "Две пары")).toBe(true);
    expect(attacks.filter((attack) => attack.score.label === "Пара")).toHaveLength(4);
    expect(new Set(attacks.map((attack) => attack.id)).size).toBe(attacks.length);
  });

  it("accepts a five-card straight including ace-low ordering", () => {
    const table = [card("Ace"), card("Two", "Spades"), card("Three"), card("Four"), card("Five")];
    expect(selectedAttack(table, [4, 3, 2, 1, 0])?.score).toMatchObject({ label: "Стрит", points: 9 });
  });
});

describe("selection and batch discard", () => {
  it("toggles hand and table groups independently and maintains the single-card primary", () => {
    prepare([card("Ace"), card("Ace", "Clubs"), null, null, null], [card("King"), card("Queen")]);
    game().toggleHandCard(0);
    game().toggleHandCard(1);
    expect(game().selectedHandIndices).toEqual([0, 1]);
    expect(game().selectedHandIndex).toBeNull();
    game().toggleHandCard(0);
    expect(game().selectedHandIndex).toBe(1);
    game().toggleTableCard(0);
    game().toggleTableCard(1);
    expect(game().selectedHandIndices).toEqual([]);
    expect(game().selectedTableIndices).toEqual([0, 1]);
    expect(game().actionsLeft).toBe(2);
    game().clearSelection();
    expect(game().selectedTableIndices).toEqual([]);
  });

  it("discards an entire selected hand batch for one action without measuring it", () => {
    const first = game().players[0].hand[0];
    const second = game().players[0].hand[1];
    const entangledBefore = [first.isEntangled, second.isEntangled];
    game().toggleHandCard(0);
    game().toggleHandCard(1);
    game().discardSelected();
    expect(game().actionsLeft).toBe(1);
    expect(game().players[0].hand).toHaveLength(3);
    expect(game().discard).toEqual([first, second]);
    expect([first.isEntangled, second.isEntangled]).toEqual(entangledBefore);
    expect(game().selectedHandIndices).toEqual([]);
    expect(game().players[0].totalPoints).toBe(0);
  });

  it("discards selected board cards and recomputes the board without earning points", () => {
    const first = card("Ace"),
      second = card("Ace", "Clubs"),
      retained = card("King");
    prepare([first, second, retained, null, null]);
    game().selectTableCards([0, 1]);
    game().discardSelected();
    expect(game().players[0].table).toEqual([null, null, retained, null, null]);
    expect(game().discard).toEqual([first, second]);
    expect(game().players[0].score.points).toBe(1);
    expect(game().players[0].totalPoints).toBe(0);
    expect(game().actionsLeft).toBe(1);
  });
});

describe("cumulative attack scoring", () => {
  it("adds points only when attacking and consumes exactly that combination", () => {
    const first = card("Ace"),
      second = card("Ace", "Clubs"),
      retained = card("King");
    prepare([first, second, retained, null, null]);
    expect(game().players[0].totalPoints).toBe(0);
    game().selectTableCards([0, 1]);
    game().attackSelected();
    expect(game().players[0].totalPoints).toBe(3);
    expect(game().players[0].table).toEqual([null, null, retained, null, null]);
    expect(game().discard).toEqual([first, second]);
    expect(game().selectedTableIndices).toEqual([]);
    expect(game().actionsLeft).toBe(1);
    const before = game();
    game().attackSelected();
    expect(game()).toBe(before);
  });

  it("accumulates successive attacks rather than replacing the previous score", () => {
    prepare([card("Ace"), card("Ace", "Clubs"), card("King"), card("King", "Spades"), null]);
    game().selectTableCards([0, 1]);
    game().attackSelected();
    game().selectTableCards([2, 3]);
    game().attackSelected();
    expect(game().players[0].totalPoints).toBe(6);
    expect(game().discard).toHaveLength(4);
    expect(game().actionsLeft).toBe(0);
  });

  it("does not cap accumulated points at the maximum price of a single combination", () => {
    prepare([card("Ace"), card("Ace", "Clubs"), null, null, null]);
    const state = game();
    gameStore.setState({ players: [{ ...state.players[0], totalPoints: 19 }, state.players[1]] });
    game().selectTableCards([0, 1]);
    game().attackSelected();
    expect(game().players[0].totalPoints).toBe(22);
    expect(game().phase).toBe("playing");
  });

  it("rejects invalid attacks, exhausted actions and mixed or invalid selections atomically", () => {
    prepare([card("Ace"), card("King"), null, null, null]);
    game().selectTableCards([0, 1]);
    const before = game();
    game().attackSelected();
    expect(game()).toBe(before);
    gameStore.setState({ selectedTableIndices: [0, 0] });
    const duplicated = game();
    game().discardSelected();
    expect(game()).toBe(duplicated);
    gameStore.setState({ selectedTableIndices: [0], selectedHandIndices: [0] });
    const mixed = game();
    game().discardSelected();
    expect(game()).toBe(mixed);
    gameStore.setState({ selectedTableIndices: [0], selectedHandIndices: [], actionsLeft: 0 });
    const exhausted = game();
    game().attackSelected();
    game().discardSelected();
    expect(game()).toBe(exhausted);
  });

  it("determines the winner from earned totals after the final board card is discarded", () => {
    prepare([card("King"), null, null, null, null], []);
    const state = game();
    gameStore.setState({
      players: [
        { ...state.players[0], totalPoints: 7 },
        { ...state.players[1], hand: [], totalPoints: 13 }
      ]
    });
    expect(game().phase).toBe("playing");
    game().selectTableCards([0]);
    game().discardSelected();
    expect(game().phase).toBe("finished");
    expect(game().winner).toBe(1);
  });

  it("lets the AI attack without cards in hand and clean up a stranded board", () => {
    game().startGame("computer");
    const state = game();
    gameStore.setState({
      deck: new Deck({ cards: [] }),
      activePlayerId: 1,
      players: [
        { ...state.players[0], hand: [], table: [null, null, null, null, null] },
        { ...state.players[1], hand: [], table: [card("Ace"), card("Ace", "Clubs"), card("King"), null, null] }
      ]
    });
    game().performComputerAction(game().gameId, game().turn);
    expect(game().players[1].totalPoints).toBe(3);
    expect(game().phase).toBe("playing");
    game().performComputerAction(game().gameId, game().turn);
    expect(game().phase).toBe("finished");
    expect(game().winner).toBe(1);
    expect(game().discard).toHaveLength(3);
  });
});
