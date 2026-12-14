import { beforeEach, describe, expect, it } from "vitest";
import { findAttacks } from "../src/engine/game/attacks";
import { Card } from "../src/engine/game/card";
import { Deck } from "../src/engine/game/deck";
import type { Players, TableSlot } from "../src/engine/game/player";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { evaluatePokerHand } from "../src/engine/game/scoring";
import { State } from "../src/engine/math/state";
import { gameStore } from "../src/stores/game";
import type { Rank, Suit } from "../src/types/card.types";

const card = (rank: Rank, suit: Suit = "Hearts") => new QuantumCard([new Card(suit, rank)]);
const emptyTable = (): TableSlot[] => [null, null, null, null, null];
const game = () => gameStore.getState();
const computerStep = () => game().performComputerAction(game().gameId, game().turn);

const setHands = (first: QuantumCard[], second: QuantumCard[], deck: QuantumCard[] = []) => {
  const players: Players = [
    { ...game().players[0], hand: first, table: emptyTable(), score: evaluatePokerHand([]) },
    { ...game().players[1], hand: second, table: emptyTable(), score: evaluatePokerHand([]) }
  ];
  gameStore.setState({ players, deck: new Deck({ cards: deck }), discard: [] });
};

beforeEach(() => game().startGame("human"));

describe("two-player game", () => {
  it.each(["human", "computer"] as const)("deals two separate hands in %s mode", (mode) => {
    game().startGame(mode);
    expect(game().players.map((player) => player.hand.length)).toEqual([5, 5]);
    expect(game().deck?.cards).toHaveLength(42);
    expect(game().players[1].isComputer).toBe(mode === "computer");
    expect(game().players[0].table).not.toBe(game().players[1].table);
    const ids = [...game().players.flatMap((player) => player.hand), ...game().deck!.cards].map(
      (current) => current.id
    );
    expect(new Set(ids).size).toBe(52);
  });

  it("plays only onto the active player's table and spends two actions", () => {
    setHands([card("Ace"), card("Ace", "Spades"), card("King")], [card("Two")]);
    game().playCard(0, 0);
    game().playCard(0, 1);
    expect(game().players[0].score.points).toBe(3);
    expect(game().players[1].score.points).toBe(0);
    expect(game().actionsLeft).toBe(0);
    const snapshot = game();
    game().playCard(0, 2);
    game().discardCard(0);
    game().selectHandCard(0);
    expect(game()).toBe(snapshot);
  });

  it("refills the outgoing hand and requires a handoff before player two can act", () => {
    game().playCard(0, 0);
    game().selectHandCard(0);
    game().endTurn();
    expect(game().players[0].hand).toHaveLength(5);
    expect(game().deck?.cards).toHaveLength(41);
    expect(game().activePlayerId).toBe(1);
    expect(game().selectedHandIndex).toBeNull();
    expect(game().actionsLeft).toBe(2);
    expect(game().awaitingHandoff).toBe(true);
    const snapshot = game();
    game().endTurn();
    game().playCard(0, 0);
    game().selectHandCard(0);
    expect(game()).toBe(snapshot);
    game().confirmHandoff();
    game().playCard(0, 0);
    expect(game().players[1].table[0]).not.toBeNull();
    expect(game().players[0].table.filter(Boolean)).toHaveLength(1);
    game().endTurn();
    expect(game().activePlayerId).toBe(0);
    expect(game().awaitingHandoff).toBe(true);
  });

  it("replaces an occupied slot and sends the old card to the shared discard", () => {
    const first = card("Two");
    const second = card("Ace");
    setHands([first, second], [card("King")]);
    game().playCard(0, 0);
    game().replaceSlot(0, 0);
    expect(game().players[0].table[0]).toBe(second);
    expect(game().discard).toEqual([first]);
    expect(game().actionsLeft).toBe(0);
  });

  it("rejects invalid indices and occupied/empty slot mismatches without spending actions", () => {
    game().playCard(0, 0);
    const snapshot = game();
    game().playCard(0, 0);
    game().replaceSlot(0, 1);
    for (const index of [-1, 1.5, NaN, Infinity, 9]) {
      game().playCard(index, 1);
      game().playCard(0, index);
      game().discardCard(index);
    }
    expect(game()).toBe(snapshot);
  });

  it("collapses linked cards across both hands, the deck and discard", () => {
    const candidates = [
      new Card("Hearts", "Ace"),
      new Card("Clubs", "King"),
      new Card("Diamonds", "Queen"),
      new Card("Spades", "Jack")
    ];
    const state = new State(4);
    const linked = candidates.map((_, index) => new QuantumCard(candidates, true, state, index));
    setHands([linked[0]], [linked[1]], [linked[2]]);
    gameStore.setState({ discard: [linked[3]] });
    game().playCard(0, 0);
    expect(linked.every((current) => !current.isEntangled && current.cards.length === 1)).toBe(true);
    expect(new Set(linked.map((current) => current.cards[0])).size).toBe(4);
    expect(game().players[1].hand[0]).toBe(linked[1]);
  });

  it("keeps quantum actions available and refreshes both players' shared state", () => {
    const state = new State(2);
    const candidates = [new Card("Hearts", "Ace"), new Card("Spades", "King")];
    setHands([new QuantumCard(candidates, true, state, 0)], [new QuantumCard(candidates, true, state, 1)]);
    const previousPlayers = game().players;
    game().selectHandCard(0);
    game().shiftPhase();
    game().evolve();
    expect(game().actionsLeft).toBe(0);
    expect(game().players[0]).not.toBe(previousPlayers[0]);
    expect(game().players[1]).not.toBe(previousPlayers[1]);
    expect(state.collapsed).toBe(false);
    expect(state.getProbabilities().reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
  });

  it("keeps a player with board cards eligible after their hand is empty", () => {
    setHands([card("Ace")], [card("King"), card("Queen"), card("Jack")]);
    game().playCard(0, 0);
    game().endTurn();
    game().confirmHandoff();
    game().playCard(0, 0);
    game().playCard(0, 1);
    game().endTurn();
    expect(game().activePlayerId).toBe(0);
    expect(game().awaitingHandoff).toBe(true);
    game().confirmHandoff();
    game().selectTableCards([0]);
    game().discardSelected();
    game().endTurn();
    game().confirmHandoff();
    game().discardCard(0);
    game().selectTableCards([0, 1]);
    game().discardSelected();
    expect(game().phase).toBe("finished");
    expect(game().winner).toBeNull();
  });

  it("awards cumulative attack points only after all hands, boards and deck are exhausted", () => {
    setHands([card("Ace"), card("Ace", "Clubs")], []);
    game().playCard(0, 0);
    game().playCard(0, 1);
    expect(game().phase).toBe("playing");
    expect(game().players[0].totalPoints).toBe(0);
    game().endTurn();
    game().selectTableCards([0, 1]);
    game().attackSelected();
    expect(game().phase).toBe("finished");
    expect(game().winner).toBe(0);
    expect(game().players[0].totalPoints).toBe(3);
    expect(game().players[0].score.points).toBe(0);
    const snapshot = game();
    game().endTurn();
    game().discardCard(0);
    expect(game()).toBe(snapshot);
  });

  it("does not end at 20 points while the opponent still has cards", () => {
    const royal = ["Ten", "Jack", "Queen", "King", "Ace"].map((rank) => card(rank as Rank));
    setHands([royal[4]], [card("Two")]);
    const players: Players = [{ ...game().players[0], table: [...royal.slice(0, 4), null] }, game().players[1]];
    gameStore.setState({ players });
    game().playCard(0, 4);
    expect(game().phase).toBe("playing");
    expect(game().players[0].score.points).toBe(20);
    expect(game().players[0].totalPoints).toBe(0);
    game().selectTableCards([0, 1, 2, 3, 4]);
    game().attackSelected();
    expect(game().phase).toBe("playing");
    expect(game().winner).toBeNull();
    expect(game().players[0].totalPoints).toBe(20);
    expect(game().players[1].hand).toHaveLength(1);
  });
});

describe("computer turns", () => {
  beforeEach(() => game().startGame("computer"));

  it("blocks human controls during the computer's turn", () => {
    game().endTurn();
    expect(game().awaitingHandoff).toBe(false);
    const snapshot = game();
    game().selectHandCard(0);
    game().playCard(0, 0);
    game().discardCard(0);
    game().shiftPhase();
    game().evolve();
    game().endTurn();
    expect(game()).toBe(snapshot);
  });

  it("spends two actions, refills its hand and returns control to player one", () => {
    game().endTurn();
    computerStep();
    expect(game().actionsLeft).toBe(1);
    computerStep();
    expect(game().actionsLeft).toBe(0);
    expect(game().players[1].table.filter(Boolean)).toHaveLength(2);
    computerStep();
    expect(game().activePlayerId).toBe(0);
    expect(game().players[1].hand).toHaveLength(5);
    expect(game().actionsLeft).toBe(2);
  });

  it("ignores callbacks from a previous game or turn", () => {
    game().endTurn();
    const { gameId, turn } = game();
    game().startGame("computer");
    game().endTurn();
    const snapshot = game();
    game().performComputerAction(gameId, turn);
    game().performComputerAction(game().gameId, turn - 1);
    expect(game()).toBe(snapshot);
  });

  it.each(["human", "computer"] as const)("completes an entire %s game without losing or duplicating cards", (mode) => {
    game().startGame(mode);
    let steps = 0;

    while (game().phase === "playing" && steps++ < 240) {
      const current = game();
      const allCards = [
        ...current.players.flatMap((player) => [
          ...player.hand,
          ...player.table.filter((slot): slot is QuantumCard => slot !== null)
        ]),
        ...current.deck!.cards,
        ...current.discard
      ];
      expect(allCards).toHaveLength(52);
      expect(new Set(allCards.map((item) => item.id)).size).toBe(52);

      if (current.awaitingHandoff) current.confirmHandoff();
      else if (current.players[current.activePlayerId].isComputer) computerStep();
      else if (current.actionsLeft === 0) current.endTurn();
      else {
        const player = current.players[current.activePlayerId];
        const attack = findAttacks(player.table)[0];
        if (attack) {
          current.selectTableCards(attack.indices);
          game().attackSelected();
        } else if (player.hand.length) {
          const slot = player.table.indexOf(null);
          if (slot >= 0) current.playCard(0, slot);
          else current.discardCard(0);
        } else {
          const indices = player.table.flatMap((card, index) => (card ? [index] : []));
          if (indices.length) {
            current.selectTableCards(indices);
            game().discardSelected();
          } else current.endTurn();
        }
      }
    }

    expect(steps).toBeLessThan(240);
    expect(game().discard).toHaveLength(52);
    expect(new Set(game().discard.map((card) => card.id)).size).toBe(52);
    expect(["finished", "won"]).toContain(game().phase);
  });
});
