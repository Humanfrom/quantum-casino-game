import { beforeEach, describe, expect, it, vi } from "vitest";
import { Card } from "../src/engine/game/card";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { State } from "../src/engine/math/state";
import { HumanCommands } from "../src/game/HumanCommands";
import { gameStore } from "../src/stores/game";

const game = () => gameStore.getState();
const quantumCard = () =>
  new QuantumCard(
    [new Card("Hearts", "Ace"), new Card("Spades", "King")],
    true,
    new State(2, [
      { re: Math.sqrt(0.7), im: 0 },
      { re: 0, im: Math.sqrt(0.3) }
    ])
  );

beforeEach(() => game().startGame("human"));

describe("human command boundary", () => {
  it("applies a science operation to the requested card even if that card is already selected", () => {
    const first = quantumCard();
    const requested = quantumCard();
    const initialFirst = first.state!.snapshot();
    const state = game();
    gameStore.setState({ players: [{ ...state.players[0], hand: [first, requested] }, state.players[1]] });
    const applied = vi.fn();
    const commands = new HumanCommands(() => false, applied);
    commands.select(0);
    commands.select(1);
    expect(commands.select(1)).toBe(true);
    expect(commands.act("phase")).toBe(true);
    expect(game().quantumHistory[0].cardId).toBe(requested.id);
    expect(first.state!.snapshot()).toEqual(initialFirst);
    expect(applied).toHaveBeenCalledOnce();
  });

  it("blocks both selection and mutation while the scene or a dialog blocks interaction", () => {
    const first = quantumCard();
    const second = quantumCard();
    const state = game();
    gameStore.setState({ players: [{ ...state.players[0], hand: [first, second] }, state.players[1]] });
    game().selectHandCard(0);
    const before = game();
    const commands = new HumanCommands(() => true, vi.fn());
    expect(commands.select(1)).toBe(false);
    expect(commands.act("phase")).toBe(false);
    expect(commands.act("endTurn")).toBe(false);
    commands.pick({ kind: "slot", playerId: 0, index: 0 });
    expect(game()).toBe(before);
  });

  it("allows ending a turn after the action budget has been exhausted", () => {
    const commands = new HumanCommands(() => false, vi.fn());
    game().discardCard(0);
    game().discardCard(0);
    expect(game().actionsLeft).toBe(0);
    expect(commands.act("endTurn")).toBe(true);
    expect(game().activePlayerId).toBe(1);
  });
});
