import { describe, expect, it } from "vitest";
import { State } from "../src/engine/math/state";
import { Card } from "../src/engine/game/card";
import { QuantumCard } from "../src/engine/game/quantum-card";
import { EVOLUTION_STEP, PHASE_ANGLE } from "../src/engine/quantum/model";
import type { QuantumSnapshot } from "../src/engine/quantum/snapshot";

const example = () =>
  new State(3, [
    { re: Math.sqrt(0.1), im: 0 },
    { re: 0, im: Math.sqrt(0.3) },
    { re: -Math.sqrt(0.6), im: 0 }
  ]);

const closeSnapshots = (actual: QuantumSnapshot, expected: QuantumSnapshot) => {
  expect(actual.collapsed).toBe(expected.collapsed);
  actual.amplitudes.forEach((value, index) => {
    expect(value.re).toBeCloseTo(expected.amplitudes[index].re, 12);
    expect(value.im).toBeCloseTo(expected.amplitudes[index].im, 12);
    expect(actual.probabilities[index]).toBeCloseTo(expected.probabilities[index], 12);
  });
};

describe("inspectable quantum operators", () => {
  it("normalizes initial amplitudes and reports Born probabilities and phases", () => {
    const state = new State(2, [
      { re: 3, im: 0 },
      { re: 0, im: 4 }
    ]);
    const snapshot = state.snapshot();
    expect(snapshot.probabilities[0]).toBeCloseTo(9 / 25, 12);
    expect(snapshot.probabilities[1]).toBeCloseTo(16 / 25, 12);
    expect(snapshot.phases[0]).toBe(0);
    expect(snapshot.phases[1]).toBeCloseTo(Math.PI / 2, 12);
  });

  it("keeps preview and snapshots isolated from the live state", () => {
    const state = example();
    const before = state.snapshot();
    const preview = state.preview("evolve");
    expect(state.snapshot()).toEqual(before);
    expect(preview).not.toEqual(before);
    preview.probabilities[0] = 999;
    (preview.amplitudes[0] as { re: number }).re = 999;
    expect(state.snapshot()).toEqual(before);
  });

  it.each(["shiftPhase", "evolve"] as const)("commits exactly the displayed %s preview", (action) => {
    const state = example();
    const preview = state.preview(action);
    if (action === "shiftPhase") state.shiftPhase();
    else state.evolve();
    closeSnapshots(state.snapshot(), preview);
  });

  it("changes relative phase without changing immediate measurement probabilities", () => {
    const state = example();
    const before = state.snapshot();
    state.shiftPhase();
    const after = state.snapshot();
    after.probabilities.forEach((value, index) => expect(value).toBeCloseTo(before.probabilities[index], 12));
    expect(after.amplitudes[0].re).toBeCloseTo(before.amplitudes[0].re * Math.cos(PHASE_ANGLE), 12);
    expect(after.phases).not.toEqual(before.phases);
  });

  it("uses exact unitary mixing with the analytic two-state probabilities", () => {
    const state = new State(2, [
      { re: 1, im: 0 },
      { re: 0, im: 0 }
    ]);
    state.evolve(EVOLUTION_STEP);
    expect(state.getProbabilities()[0]).toBeCloseTo(Math.cos(EVOLUTION_STEP / 2) ** 2, 12);
    expect(state.getProbabilities()[1]).toBeCloseTo(Math.sin(EVOLUTION_STEP / 2) ** 2, 12);
  });

  it("preserves total probability and reverses evolution without renormalization", () => {
    const state = example();
    const before = state.snapshot();
    for (let index = 0; index < 100; index++) state.evolve(0.18);
    expect(state.getProbabilities().reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 12);
    for (let index = 0; index < 100; index++) state.evolve(-0.18);
    closeSnapshots(state.snapshot(), before);
  });

  it("makes a phase shift observable through subsequent interference", () => {
    const amplitudes = [
      { re: Math.SQRT1_2, im: 0 },
      { re: 0, im: Math.SQRT1_2 }
    ];
    const direct = new State(2, amplitudes);
    const shifted = new State(2, amplitudes);
    direct.evolve();
    shifted.shiftPhase().evolve();
    expect(Math.abs(direct.getProbabilities()[0] - shifted.getProbabilities()[0])).toBeGreaterThan(0.005);
  });

  it("rejects invalid dimensions, amplitudes and operator parameters", () => {
    expect(() => new State(0)).toThrow();
    expect(() => new State(1.5)).toThrow();
    expect(() => new State(2, [{ re: 1, im: 0 }])).toThrow();
    expect(() => new State(1, [{ re: 0, im: 0 }])).toThrow();
    expect(() => example().preview("evolve", NaN)).toThrow();
    expect(() => example().shiftPhase(Infinity)).toThrow();
  });
});

describe("shared card assignment states", () => {
  const candidates = [new Card("Hearts", "Ace"), new Card("Clubs", "King"), new Card("Diamonds", "Queen")];

  it("reports the correct cyclic probability marginal for each card", () => {
    const state = example();
    const cards = candidates.map((_, index) => new QuantumCard(candidates, true, state, index));
    const expected = [
      [0.1, 0.3, 0.6],
      [0.6, 0.1, 0.3],
      [0.3, 0.6, 0.1]
    ];
    cards.forEach((card, index) =>
      card.getProbabilities().forEach((value, candidate) => expect(value).toBeCloseTo(expected[index][candidate], 12))
    );
    for (let index = 0; index < 3; index++) {
      expect(cards.reduce((sum, card) => sum + card.getProbabilities()[index], 0)).toBeCloseTo(1, 12);
    }
  });

  it("rotates preview amplitudes and probabilities into the selected card's candidate order", () => {
    const state = example();
    const card = new QuantumCard(candidates, true, state, 2);
    const before = card.getSnapshot();
    const preview = card.preview("evolve");
    expect(card.getSnapshot()).toEqual(before);
    card.evolve();
    closeSnapshots(card.getSnapshot(), preview);
    expect(card.getSnapshot().amplitudes[0]).toEqual(state.snapshot().amplitudes[1]);
  });

  it("samples one shared assignment and collapses to distinct physical cards", () => {
    const state = new State(3, [
      { re: 0, im: 0 },
      { re: 0, im: 0 },
      { re: 1, im: 0 }
    ]);
    const cards = candidates.map((_, index) => new QuantumCard(candidates, true, state, index));
    expect(cards.map((card) => card.getProbabilities().indexOf(1))).toEqual([2, 0, 1]);
    cards.forEach((card) => expect(card.collapse()).toBe(true));
    expect(cards.map((card) => card.cards[0])).toEqual([candidates[2], candidates[0], candidates[1]]);
    expect(new Set(cards.map((card) => card.cards[0])).size).toBe(3);
    expect(state.snapshot().probabilities).toEqual([0, 0, 1]);
    const result = state.measure();
    result[0] = 99;
    expect(state.measure()).toEqual([2, 0, 1]);
    expect(cards.every((card) => !card.isEntangled && card.getSnapshot().collapsed)).toBe(true);
  });

  it("does not evolve or remeasure a collapsed state", () => {
    const state = example();
    const measurement = state.measure();
    const before = state.snapshot();
    state.shiftPhase().evolve();
    expect(state.snapshot()).toEqual(before);
    expect(state.preview("evolve")).toEqual(before);
    expect(state.measure()).toEqual(measurement);
  });
});
