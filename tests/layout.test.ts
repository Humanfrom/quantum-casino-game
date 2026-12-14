import { beforeEach, describe, expect, it } from "vitest";
import { buildCardLayout, canHumanAct, slotPosition, viewPlayer } from "../src/scene/layout";
import { gameStore } from "../src/stores/game";

const game = () => gameStore.getState();
beforeEach(() => game().startGame("computer"));

describe("Three.js scene layout", () => {
  it("shows the player's five cards and hides all five opponent cards", () => {
    const layout = buildCardLayout(game());
    expect(layout).toHaveLength(10);
    expect(layout.filter((card) => !card.faceDown).map((card) => card.playerId)).toEqual([0, 0, 0, 0, 0]);
    expect(layout.filter((card) => card.interactive)).toHaveLength(5);
    expect(layout.filter((card) => card.faceDown).every((card) => card.label.endsWith("скрыта"))).toBe(true);
  });

  it("keeps the human's point of view while the computer plays and blocks picking", () => {
    game().endTurn();
    expect(viewPlayer(game())).toBe(0);
    expect(canHumanAct(game())).toBe(false);
    const layout = buildCardLayout(game());
    expect(layout.every((card) => !card.interactive)).toBe(true);
    expect(layout.filter((card) => card.playerId === 1).every((card) => card.faceDown)).toBe(true);
  });

  it("hides both hands during handoff, then reveals only the next player's hand", () => {
    game().startGame("human");
    game().endTurn();
    expect(viewPlayer(game())).toBe(1);
    expect(buildCardLayout(game()).every((card) => card.faceDown && !card.interactive)).toBe(true);
    game().confirmHandoff();
    const layout = buildCardLayout(game());
    expect(layout.filter((card) => !card.faceDown).every((card) => card.playerId === 1)).toBe(true);
    expect(layout.filter((card) => card.interactive)).toHaveLength(5);
  });

  it("gives each player the near table row when viewed from their side", () => {
    expect(slotPosition(0, 2, 0).z).toBeGreaterThan(0);
    expect(slotPosition(1, 2, 0).z).toBeLessThan(0);
    expect(slotPosition(1, 2, 1).z).toBeGreaterThan(0);
    expect(slotPosition(0, 2, 1).z).toBeLessThan(0);
  });

  it("keeps both players' table cards visible while hands are hidden", () => {
    game().startGame("human");
    game().playCard(0, 0);
    game().endTurn();
    const table = buildCardLayout(game()).filter((card) => card.zone === "table");
    expect(table).toHaveLength(1);
    expect(table[0].faceDown).toBe(false);
    expect(table[0].interactive).toBe(false);
  });

  it("does not measure cards or mutate the deck while preparing visuals", () => {
    const states = game()
      .players.flatMap((player) => player.hand)
      .filter((card) => card.isEntangled)
      .map((card) => card.state!);
    const before = states.map((state) => state.getProbabilities());
    const deckCount = game().deck!.cards.length;
    buildCardLayout(game());
    buildCardLayout(game());
    expect(states.every((state) => !state.collapsed)).toBe(true);
    expect(states.map((state) => state.getProbabilities())).toEqual(before);
    expect(game().deck!.cards).toHaveLength(deckCount);
  });

  it("makes all cards unselectable after the action budget is spent", () => {
    game().discardCard(0);
    game().discardCard(0);
    expect(canHumanAct(game())).toBe(false);
    expect(buildCardLayout(game()).every((card) => !card.interactive)).toBe(true);
  });
});
