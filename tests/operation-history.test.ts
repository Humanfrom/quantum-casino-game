import { beforeEach, describe, expect, it } from "vitest";
import { Card } from "../src/engine/game/card";
import { Deck } from "../src/engine/game/deck";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { State } from "../src/engine/math/state";
import { EVOLUTION_STEP, PHASE_ANGLE } from "../src/engine/quantum/model";
import { gameStore } from "../src/stores/game";

const game = () => gameStore.getState();

const prepareGroup = () => {
  const shared = new State(2, [
    { re: Math.sqrt(0.8), im: 0 },
    { re: 0, im: Math.sqrt(0.2) }
  ]);
  const candidates = [new Card("Hearts", "Ace"), new Card("Spades", "King")];
  // The observing card is member one, so its marginal is rotated relative to the joint basis.
  const observed = new QuantumCard(candidates, true, shared, 1);
  const partner = new QuantumCard(candidates, true, shared, 0);
  const state = game();
  gameStore.setState({
    deck: new Deck({ cards: [] }),
    players: [
      { ...state.players[0], hand: [observed] },
      { ...state.players[1], hand: [partner] }
    ]
  });
  game().selectHandCard(0);
  return { shared, observed, partner };
};

beforeEach(() => game().startGame("human"));

describe("immutable scientific operation history", () => {
  it("records actual shared amplitudes rather than the selected card's rotated marginal", () => {
    const { shared, observed } = prepareGroup();
    const before = shared.snapshot();
    const expected = shared.preview("shiftPhase", PHASE_ANGLE);
    expect(observed.getProbabilities()).not.toEqual(before.probabilities);
    game().shiftPhase();
    const [record] = game().quantumHistory;
    expect(record).toMatchObject({
      cardId: observed.id,
      cardIndex: 1,
      action: "shiftPhase",
      parameter: PHASE_ANGLE,
      playerId: 0,
      turn: 1
    });
    expect(record.before).toEqual(before);
    expect(record.after).toEqual(expected);
    expect(record.after).toEqual(shared.snapshot());
  });

  it("keeps past snapshots unchanged when later operations mutate the shared engine state", () => {
    const { shared } = prepareGroup();
    game().shiftPhase();
    const first = game().quantumHistory[0];
    const retained = structuredClone(first);
    const expected = shared.preview("evolve", EVOLUTION_STEP);
    game().evolve();
    const [second] = game().quantumHistory;
    expect(second.action).toBe("evolve");
    expect(second.parameter).toBe(EVOLUTION_STEP);
    expect(second.before).toEqual(first.after);
    expect(second.after).toEqual(expected);
    expect(first).toEqual(retained);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.after)).toBe(true);
    expect(Object.isFrozen(first.after.amplitudes)).toBe(true);
    expect(Object.isFrozen(first.after.amplitudes[0])).toBe(true);
    expect(Object.isFrozen(first.after.probabilities)).toBe(true);
  });

  it("records a measurement with the group before and after collapse", () => {
    const { observed, partner, shared } = prepareGroup();
    const before = shared.snapshot();
    game().playSelectedToSlot(0);
    const [record] = game().quantumHistory;
    expect(record.action).toBe("measure");
    expect(record.cardId).toBe(observed.id);
    expect(record.cardIndex).toBe(1);
    expect(record.before).toEqual(before);
    expect(record.after).toEqual(shared.snapshot());
    expect(record.after.collapsed).toBe(true);
    expect([...record.after.probabilities].sort()).toEqual([0, 1]);
    expect(partner.isEntangled).toBe(false);
  });

  it("does not add records for rejected operations or ordinary cards", () => {
    game().shiftPhase();
    game().evolve();
    const state = game();
    gameStore.setState({
      players: [{ ...state.players[0], hand: [new QuantumCard([new Card("Clubs", "Two")])] }, state.players[1]]
    });
    game().selectHandCard(0);
    game().shiftPhase();
    game().evolve();
    game().playSelectedToSlot(0);
    expect(game().quantumHistory).toHaveLength(0);
  });

  it("bounds the history and clears it when a new game begins", () => {
    prepareGroup();
    for (let index = 0; index < 15; index++) {
      gameStore.setState({ actionsLeft: 2 });
      game().shiftPhase();
    }
    expect(game().quantumHistory).toHaveLength(12);
    const ids = game().quantumHistory.map((record) => record.id);
    expect(new Set(ids).size).toBe(12);
    game().startGame("computer");
    expect(game().quantumHistory).toEqual([]);
  });
});
