import { beforeEach, describe, expect, it } from "vitest";
import { Card } from "../src/engine/game/card";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { buildCardLayout } from "../src/scene/layout";
import { sameTarget } from "../src/scene/runtime/SceneInput";
import { gameStore } from "../src/stores/game";

const game = () => gameStore.getState();
beforeEach(() => game().startGame("computer"));

describe("scene selection and combination feedback", () => {
  it("renders all selected hand cards rather than only the quantum primary", () => {
    gameStore.setState({ selectedHandIndices: [0, 2], selectedTableIndices: [], selectedHandIndex: 2 });
    const selected = buildCardLayout(game()).filter((card) => card.zone === "hand" && card.selected);
    expect(selected.map((card) => card.index)).toEqual([0, 2]);
  });

  it("allows selecting owned table cards without selecting a hand card and marks attack participants", () => {
    const first = new QuantumCard([new Card("Hearts", "Two")]);
    const second = new QuantumCard([new Card("Spades", "Two")]);
    const player = { ...game().players[0], table: [first, second, null, null, null] };
    gameStore.setState({
      players: [player, game().players[1]],
      selectedHandIndex: null,
      selectedHandIndices: [],
      selectedTableIndices: [0]
    });
    const table = buildCardLayout(game()).filter((card) => card.zone === "table");
    expect(table).toHaveLength(2);
    expect(table.every((card) => card.interactive && card.attackReady)).toBe(true);
    expect(table.map((card) => card.selected)).toEqual([true, false]);
  });

  it("does not enable the opponent's table even if it forms a combination", () => {
    const table = [
      new QuantumCard([new Card("Hearts", "King")]),
      new QuantumCard([new Card("Clubs", "King")]),
      null,
      null,
      null
    ];
    gameStore.setState({ players: [game().players[0], { ...game().players[1], table }] });
    const opponent = buildCardLayout(game()).filter((card) => card.zone === "table");
    expect(opponent.every((card) => !card.interactive && !card.selected && !card.attackReady && !card.faceDown)).toBe(
      true
    );
  });

  it("treats the deck as its own target, independent of player and slot indices", () => {
    expect(sameTarget({ kind: "deck" }, { kind: "deck" })).toBe(true);
    expect(sameTarget({ kind: "deck" }, { kind: "hand", playerId: 0, index: 0 })).toBe(false);
    expect(sameTarget({ kind: "slot", playerId: 0, index: 1 }, { kind: "slot", playerId: 1, index: 1 })).toBe(false);
  });
});
