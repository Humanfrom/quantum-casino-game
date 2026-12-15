import { describe, expect, it, vi } from "vitest";
import * as random from "../src/utils";
import { Round, createDeal, outcome, updateOpening } from "../src/engine/game/round";
import { canSolve, shortcut } from "../src/engine/game/opening";
import { binary, calculate, cardType, unary, type Card } from "../src/engine/game/expression";
import type { DealtCard } from "../src/engine/game/quantum-card";

// Use explicit faces when a test needs a particular measurement outcome.
function fixedRound(deck: DealtCard[] = []) {
  return new Round(1, { input: 10, min: 42, max: 48, hand: [6, -3, "×", 12, "÷", -8, 4], deck });
}

function play(round: Round, ...faces: Card[]) {
  for (const face of faces) round.move(round.hand.find((card) => card.cards[0] === face)!.id);
}

function expectInitialChances(probabilities: number[]) {
  expect(probabilities.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1, 12);
  expect(probabilities.every((p) => p > 0 && p < 1)).toBe(true);
  expect(new Set(probabilities.map((p) => (100 * p).toFixed(1))).size).toBe(probabilities.length);
}

describe("playable deals", () => {
  it("deals all integers once, two copies of each operation and a reachable target", () => {
    // Search independently of the generator. Its recipes use at most five cards.
    for (let i = 1; i <= 60; i++) {
      const deal = createDeal(i);
      const all = [...deal.hand, ...deal.deck].flat();
      expect(all.filter((face) => typeof face === "number").sort((a, b) => a - b)).toEqual(
        Array.from({ length: 41 }, (_, i) => i - 20)
      );
      expect(all).not.toContain("+");
      expect(all.filter((face) => face === "!")).toHaveLength(2);
      for (const op of [...binary, ...unary]) expect(all.filter((f) => f === op)).toHaveLength(2);
      expect(deal.hand).toHaveLength(7);
      const reachable = (used: Card[], left: Card[]): boolean => {
        const r = calculate([deal.input, ...used]);
        if (used.length && outcome(r.value, deal) === "stable") return true;
        if (used.length === 5) return false;
        return left.some((face, i) => {
          if (r.syntaxError && cardType(face) !== "number") return false;
          return reachable(
            [...used, face],
            left.filter((_, j) => i !== j)
          );
        });
      };
      const firstBranch = deal.hand.map((entry) => (Array.isArray(entry) ? entry[0] : entry));
      expect(reachable([], firstBranch), JSON.stringify(deal)).toBe(true);
    }
  });
  it("requires an uncertain card or a paid action even on the first two levels", () => {
    for (let i = 1; i <= 60; i++) {
      const deal = createDeal(i);
      const certain = deal.hand.filter((card): card is Card => !Array.isArray(card));
      expect(canSolve(deal, certain), JSON.stringify(deal)).toBe(false);
      expect(
        deal.hand.some((card, j) => shortcut(deal, card, deal.hand.slice(0, j))),
        JSON.stringify(deal)
      ).toBe(false);
    }
  });
  it("checks subsets, permutations, bracketed input, implicit products and postfix operators", () => {
    const reaches = (input: number, value: number, ...cards: Card[]) =>
      canSolve({ input, min: value, max: value }, cards);
    expect(reaches(19, 361, "÷", "x²")).toBe(true);
    expect(reaches(240, 16, 15, "÷")).toBe(true);
    expect(reaches(10, 42, 6, "×", -3)).toBe(true);
    expect(reaches(10, 42, 6, -3)).toBe(true); // (10 − 3)(6)
    expect(reaches(10, -169, "−", "x²", 3)).toBe(true); // −(10 + 3)²
    expect(reaches(2, 120, "!", 3)).toBe(true);
    expect(reaches(146, 146, "÷")).toBe(false);
    expect(reaches(146, 146, 0)).toBe(true);
    expect(reaches(10, 42, -3, "×", 4)).toBe(false);
    expect(reaches(10, 0, 0, "÷")).toBe(true); // (10)(0)
  });
  it("distinguishes a guaranteed shortcut from a chance of success", () => {
    const target = { input: 240, min: -20, max: 20 };
    expect(shortcut(target, ["√", "log₂"], [])).toBe(true);
    expect(shortcut(target, [15, -12], ["÷"])).toBe(true);
    expect(shortcut(target, [15, 3], ["÷"])).toBe(false);
    expect(shortcut(target, [15, 0], ["÷"])).toBe(false);
  });
  it("lets the player earn a certain win by measuring before launch", () => {
    const round = new Round(3);
    const square = round.hand.find((card) => card.cards[0] === "x²")!;
    expect(square.isSuperposed).toBe(true);
    round.move(square.id);
    const rng = vi.spyOn(random, "getRandom").mockReturnValue(0);
    try {
      expect(round.act("collapse")).toBeUndefined();
      expect(round.uncertain).toBe(false);
      expect(round.points).toBe(19);
      expect(round.launch()).toBeUndefined();
      expect(round.result).toMatchObject({ value: 361, outcome: "stable" });
    } finally {
      rng.mockRestore();
    }
  });
  it("rebalances a generated puzzle without changing its target or removing its winning branch", () => {
    const target = { input: 12, min: 47, max: 53 };
    const deal = updateOpening(2, {
      ...target,
      hand: ["×", 4, [-1, 8], [9, -7], ["÷", "−"], ["√", "!"], [7, 12]],
      deck: []
    });
    expect(deal).toMatchObject(target);
    expect(deal.hand.map((card) => (Array.isArray(card) ? card[0] : card))).toEqual(["×", 4, -1, 9, "÷", "√", 7]);
    const known = deal.hand.filter((card): card is Card => !Array.isArray(card));
    expect(known).toHaveLength(3);
    expect(canSolve(deal, known)).toBe(false);
    expect(updateOpening(2, deal)).toBe(deal);
  });
  it("prepares the hand and reserve without charging points", () => {
    for (let i = 1; i <= 60; i++) {
      const round = new Round(i);
      const quantum = round.hand.filter((c) => c.isSuperposed);
      expect(quantum).toHaveLength(i <= 2 ? 4 : 5);
      expect(round.selected.isSuperposed).toBe(true);
      expect(round.deck.length).toBeGreaterThanOrEqual(round.points);
      const share = round.deck.filter(Array.isArray).length / round.deck.length;
      expect(Math.abs(share - 2 / 3)).toBeLessThan(0.05);
      expect(round.points).toBe(20);
      expect(round.history).toHaveLength(0);
      for (const entry of [...round.deal.hand, ...round.deck]) {
        if (!Array.isArray(entry)) continue;
        expect(entry.length).toBeGreaterThanOrEqual(2);
        expect(entry.length).toBeLessThanOrEqual(4);
        expect(new Set(entry).size).toBe(entry.length);
        expect(new Set(entry.map(cardType)).size).toBe(1);
      }
      for (const card of quantum) {
        expect(card.getSnapshot().collapsed).toBe(false);
        expect(card.getProbabilities()).toHaveLength(card.cards.length);
        expectInitialChances(card.getProbabilities());
      }
    }
  });
  it("draws the prepared state and charges only for the draw", () => {
    const round = fixedRound([0, ["×", "÷"]]);
    round.draw();
    expect(round.selected.cards).toEqual(["×", "÷"]);
    expect(round.selected.isSuperposed).toBe(true);
    expectInitialChances(round.selected.getProbabilities());
    round.draw();
    expect(round.selected.cards).toEqual([0]);
    expect(round.selected.isSuperposed).toBe(false);
    expect(round.points).toBe(18);
    expect(round.history).toHaveLength(0);
  });
  it("uses the dealt weights for measurement and restores them on retry", () => {
    const deal = fixedRound([[2, 5]]).deal;
    deal.weights = { [deal.hand.length]: [3, 12, 7, 11] };
    const round = new Round(1, deal);
    round.draw();
    const chances = round.selected.getProbabilities();
    expect(chances[0]).toBeCloseTo(0.2, 12);
    expect(chances[1]).toBeCloseTo(0.8, 12);
    const rng = vi.spyOn(random, "getRandom").mockReturnValueOnce(0.3);
    try {
      round.act("collapse");
      expect(round.selected.cards).toEqual([5]);
    } finally {
      rng.mockRestore();
    }
    const retry = new Round(1, deal);
    retry.draw();
    expect(retry.selected.getProbabilities()).toEqual(chances);
  });
  it("retries with the same cards, fresh amplitudes and a fresh budget", () => {
    const round = new Round(2);
    const initial = round.hand.map((card) => [card.cards, card.getSnapshot()]);
    const initialDeck = structuredClone(round.deck);
    round.act("evolve");
    round.act("collapse");
    round.draw();
    const retry = new Round(round.number, round.deal);
    expect(retry.points).toBe(20);
    expect(retry.deck).toEqual(initialDeck);
    expect(retry.hand.map((card) => [card.cards, card.getSnapshot()])).toEqual(initial);
    expect(retry.history).toEqual([]);
  });
});

describe("free editing and activation", () => {
  it("supports leading and internal parentheses", () => {
    const round = fixedRound();
    expect(round.bracket(")")).toBeTruthy();
    round.bracket("(");
    play(round, -3);
    round.bracket(")");
    play(round, "×", 6);
    expect(round.preview().value).toBe(42);
    round.clear();
    play(round, "×");
    round.bracket("(");
    play(round, 6, -3);
    round.bracket(")");
    expect(round.preview().value).toBe(30);
    round.remove();
    expect(round.launch()).toBeTruthy();
    round.clear();
    expect(round.points).toBe(20);
    expect(round.hand).toHaveLength(7);
    expect(round.chain).toEqual([]);
    expect(round.launch()).toBeTruthy();
  });
  it("keeps endpoints inclusive without rounding the actual comparison", () => {
    const deal = createDeal(1);
    expect([41.999, 42, 48, 48.0001, null].map((v) => outcome(v, deal))).toEqual([
      "low",
      "stable",
      "stable",
      "high",
      "invalid"
    ]);
  });
  it("locks the final formula and prevents repeat charging", () => {
    const round = fixedRound();
    play(round, "×", 4, 6);
    expect(round.launch()).toBeUndefined();
    expect(round.result).toEqual({ formula: "10 × 4 + 6", value: 46, outcome: "stable" });
    round.clear();
    round.move(round.hand[0].id);
    round.bracket("(");
    expect(round.launch()).toBeTruthy();
    expect(round.act("superpose")).toBeTruthy();
    expect(round.draw()).toBeTruthy();
    expect(round.points).toBe(20);
    expect(round.chain).toHaveLength(3);
  });
  it("does not spend points on invalid operations or block a free launch at zero", () => {
    const round = fixedRound(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(round.act("evolve")).toBeTruthy();
    expect(round.act("collapse")).toBeTruthy();
    for (let i = 0; i < 20; i++) expect(round.draw()).toBeUndefined();
    expect(round.draw()).toBeTruthy();
    expect(round.act("superpose")).toBeTruthy();
    expect(round.points).toBe(0);
    expect(round.hand).toHaveLength(27);
    play(round, "×", 6);
    expect(round.launch()).toBeUndefined();
    expect(round.result?.outcome).toBe("high");
  });
  it("draws zero as a valid card and protects against division by zero", () => {
    const round = fixedRound([0]);
    round.draw();
    expect(round.selected.cards).toEqual([0]);
    play(round, "÷", 0);
    expect(round.launch()).toMatch(/zero/);
    expect(round.result).toBeNull();
    expect(round.draw()).toBeTruthy();
    expect(round.points).toBe(19);
    round.clear();
    play(round, 0);
    round.launch();
    expect(round.result?.outcome).toBe("low");
  });
});

describe("quantum controls", () => {
  it("takes a compatible random card and spends exactly one point for each valid action", () => {
    const round = fixedRound(["√", 5, "×"]);
    const card = round.selected;
    expect(round.act("superpose")).toBeUndefined();
    expect(round.deck).toEqual(["√", "×"]);
    expect(card.cards).toEqual([6, 5]);
    expect(round.act("superpose")).toBeTruthy();
    expect(round.points).toBe(19);
    const before = card.getSnapshot();
    expectInitialChances(before.probabilities);
    const preview = card.preview("shiftPhase");
    round.act("shiftPhase");
    expect(card.getSnapshot()).toEqual(preview);
    expect(card.getSnapshot().phases).not.toEqual(before.phases);
    expect(card.getProbabilities()[0]).toBeCloseTo(before.probabilities[0], 12);
    const next = card.preview("evolve");
    round.act("evolve");
    expect(card.getSnapshot()).toEqual(next);
    expect(next.probabilities[0]).not.toBeCloseTo(before.probabilities[0], 5);
    round.act("collapse");
    expect(card.cards).toHaveLength(1);
    expect(card.isSuperposed).toBe(false);
    expect(round.act("superpose")).toBeTruthy();
    expect(round.points).toBe(16);
    expect(round.history).toHaveLength(4);
    expect(round.history[0].before).toEqual(next);
    expect(round.history[0].from).toEqual([6, 5]);
  });
  it.each([2, 3, 4])("randomly creates %i outcomes for one point and preserves the remainder", (size) => {
    const round = fixedRound([[1, 2, 3, 4]]);
    const rng = vi.spyOn(random, "getRandom").mockReturnValueOnce((size - 2) / 3);
    try {
      expect(round.act("superpose")).toBeUndefined();
    } finally {
      rng.mockRestore();
    }
    const card = round.selected;
    expect(round.points).toBe(19);
    expect(card.cards).toHaveLength(size);
    expect(round.deck).toHaveLength(1);
    expect([...card.cards.slice(1), ...round.deck.flat()].sort()).toEqual([1, 2, 3, 4]);
    expect(round.deal.deck).toEqual([[1, 2, 3, 4]]);
    expect(card.getProbabilities()).toHaveLength(size);
    const initial = card.getProbabilities();
    expectInitialChances(initial);
    const preview = card.preview("evolve");
    round.act("evolve");
    expect(card.getSnapshot()).toEqual(preview);
    expect(card.getProbabilities()[0]).not.toBeCloseTo(initial[0], 5);
    const candidates = [...card.cards];
    round.move(card.id);
    expect(round.preview().value).toBeNull();
    round.launch();
    expect(candidates).toContain(card.cards[0]);
    expect(card.cards).toHaveLength(1);
    expect(round.history[0].from).toEqual(candidates);
  });
  it("draws every branch and measures even the last candidate", () => {
    const round = fixedRound([
      [1, 2, 3, 4],
      ["^", "−", "×"]
    ]);
    round.draw();
    expect(round.selected.cards).toEqual(["^", "−", "×"]);
    round.draw();
    expect(round.selected.cards).toEqual([1, 2, 3, 4]);
    const rng = vi.spyOn(random, "getRandom").mockReturnValueOnce(0.9999);
    try {
      round.act("collapse");
    } finally {
      rng.mockRestore();
    }
    expect(round.selected.cards).toEqual([4]);
  });
  it("does not measure on placing, inspecting, removing or attempting an invalid run", () => {
    const round = new Round();
    const card = round.selected;
    expect(round.act("superpose")).toBeTruthy();
    const snapshot = card.getSnapshot();
    round.move(card.id);
    const prediction = round.preview();
    expect(prediction.value).toBeNull();
    expect(prediction.formula).toContain("|");
    round.move(card.id);
    round.move(card.id);
    play(round, "×");
    expect(round.launch()).toBeTruthy();
    expect(card.getSnapshot()).toEqual(snapshot);
    expect(round.points).toBe(20);
    expect(round.history).toHaveLength(0);
  });
  it("measures both the hand and the circuit once, charging nothing for launch", () => {
    const round = new Round();
    const first = round.selected;
    round.move(first.id);
    expect(round.launch()).toBeUndefined();
    expect(round.history.filter((e) => e.atLaunch)).toHaveLength(4);
    expect(round.cards.every((c) => !c.isSuperposed)).toBe(true);
    expect(round.result?.value).toBe(10 + Number(first.cards[0]));
    expect(round.points).toBe(20);
  });
  it("accepts a possible unary minus even when subtraction is the last face", () => {
    const round = fixedRound([["×", "−"]]);
    round.draw();
    round.move(round.selected.id);
    expect(round.preview()).toMatchObject({ value: null, warning: expect.stringContaining("−") });
    const rng = vi.spyOn(random, "getRandom").mockReturnValue(0.9999);
    try {
      expect(round.launch()).toBeUndefined();
      expect(round.result?.value).toBe(-10);
    } finally {
      rng.mockRestore();
    }
  });
  it("keeps an overflowing factorial editable without measuring the hand", () => {
    const round = new Round(1, { input: 28000, min: 200, max: 300, hand: ["!", [4, 6]], deck: [] });
    play(round, "!");
    expect(round.launch()).toMatch(/factorial/i);
    expect(round.result).toBeNull();
    expect(round.history).toHaveLength(0);
    expect(round.hand[0].isSuperposed).toBe(true);
    round.clear();
    expect(round.chain).toHaveLength(0);
  });
  it("reports a failed domain after measuring a previously legal superposition", () => {
    const round = fixedRound([0]);
    play(round, "÷", 6);
    round.act("superpose");
    round.selected.state!.applyMatrix([
      [
        { re: 0, im: 0 },
        { re: 0, im: 0 }
      ],
      [
        { re: 0, im: 0 },
        { re: 1, im: 0 }
      ]
    ]);
    expect(round.launch()).toBeUndefined();
    expect(round.result).toMatchObject({ value: null, outcome: "invalid", formula: "10 ÷ 0" });
  });
});
