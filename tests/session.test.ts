import { afterEach, describe, expect, it, vi } from "vitest";
import { createDeal, Round, type Deal } from "../src/engine/game/round";
import { formatTime, RoundClock, scoreRound } from "../src/engine/game/score";
import { applyStep, tutorial } from "../src/game/tutorial";
import { Progress } from "../src/game/progress";
import * as random from "../src/utils";

afterEach(() => vi.restoreAllMocks());

function store() {
  let value: string | null = null;
  return () => ({
    getItem: () => value,
    setItem: (_key: string, text: string) => {
      value = text;
    }
  });
}

function completeTour(round: Round) {
  for (let i = 0; i < tutorial.length - 1; i++) applyStep(round, i);
  expect(round.launch()).toBeUndefined();
}

describe("tutorial", () => {
  it.each([42, 45, 48])("wins on the measured value %i", (expected) => {
    const round = new Round(0);
    for (let i = 0; i < tutorial.length - 1; i++) applyStep(round, i);
    expect(tutorial.at(-1)?.action).toBe("launch");
    expect(round.result).toBeNull();
    expect(round.points).toBe(18);
    expect(round.selected.cards).toEqual([2, 5, 8]);
    const index = (expected - 42) / 3;
    const weights = round.selected.getProbabilities();
    const sample = weights.slice(0, index).reduce((a, b) => a + b, 0) + weights[index] / 2;
    vi.spyOn(random, "getRandom").mockReturnValue(sample);
    round.launch();
    expect(round.result).toMatchObject({ outcome: "stable", value: expected });
  });
});

describe("progress", () => {
  it.each([false, true])("updates an old winning opening but preserves paid actions (spent = %s)", (spent) => {
    const storage = store();
    const deal: Deal = {
      input: 19,
      min: 360,
      max: 384,
      hand: ["x²", -2, [3, 5], [4, -9], ["×", "÷"], [2, -1], [7, 8]],
      deck: [11]
    };
    const levels = [0, 1, 2].map((n) => ({ deal: createDeal(n), best: 400 }));
    levels.push({ deal, best: 380 });
    storage().setItem("quantum-fusion.v1", JSON.stringify({ levels, current: 3, sound: true, reduceMotion: false }));
    const old = new Round(3, deal);
    old.move(old.hand[0].id);
    if (spent) old.draw();
    new Progress(storage).save(old, 1234, 0);

    const progress = new Progress(storage);
    const resumed = progress.enter(3, true);
    expect(resumed.round.points).toBe(spent ? 19 : 20);
    expect(resumed.round.chain).toHaveLength(spent ? 1 : 0);
    expect(resumed.elapsed).toBe(spent ? 1234 : 0);
    if (spent) expect(resumed.round.preview().value).toBe(361);
    const fresh = spent ? progress.enter(3) : resumed;
    expect(fresh.round.deal.hand).not.toContain("x²");
    expect(fresh.round.hand.some((card) => card.isSuperposed && card.cards.includes("x²"))).toBe(true);
    progress.save(fresh.round, 456, 0);
    const reload = new Progress(storage);
    expect(reload.data.levels[3].best).toBe(380);
    expect(reload.enter(3, true).round.deal).toEqual(fresh.round.deal);
  });

  it("upgrades old plus cards without losing the active round or mixing operator types", () => {
    const storage = store();
    const deck = ["+", ["×", "+", "÷"]];
    const deal = { input: 10, min: 42, max: 48, hand: [6, -3, "×", 12, "÷", -8, 4], deck };
    const board = {
      hand: deal.hand.slice(1).map((faces) => ({ faces })),
      chain: [{ faces: 6 }],
      deck,
      selected: 6,
      points: 17,
      history: []
    };
    storage().setItem(
      "quantum-fusion.v1",
      JSON.stringify({
        levels: [
          { deal: createDeal(0), best: 400 },
          { deal, active: { board, elapsed: 9000, step: 0 } }
        ],
        current: 1,
        sound: false,
        reduceMotion: true
      })
    );
    const p = new Progress(storage);
    const { round, elapsed } = p.enter(1, true);
    expect(elapsed).toBe(9000);
    expect(round.points).toBe(17);
    expect(round.preview().value).toBe(16);
    expect(round.deck).toEqual(["!", "!", ["×", "÷"]]);
    expect(round.deck).toEqual(round.deal.deck);
    p.save(round, elapsed, 0);
    expect(new Progress(storage).enter(1, true).round.deck).toEqual(round.deck);
  });

  it.each([4, 9, 11, 15])("resumes signed targets and their boards on level %i", (number) => {
    const storage = store();
    const levels = Array.from({ length: number + 1 }, (_, i) => ({ deal: createDeal(i) }));
    storage().setItem(
      "quantum-fusion.v1",
      JSON.stringify({ levels, current: number, sound: true, reduceMotion: false })
    );
    const p = new Progress(storage);
    const { round } = p.enter(number);
    round.move(round.hand[0].id);
    p.save(round, 4812, 0);
    const restored = new Progress(storage).enter(number, true);
    expect(restored.elapsed).toBe(4812);
    expect(restored.round.deal).toEqual(round.deal);
    expect(restored.round.preview()).toEqual(round.preview());
  });

  it("saves the tour step, unlocks only on victory and keeps the best score", () => {
    const storage = store();
    const p = new Progress(storage);
    expect(() => p.enter(1)).toThrow();
    const { round } = p.enter(0);
    p.save(round, 1134, 3);
    const next = new Progress(storage);
    const resumed = next.enter(0, true);
    expect(resumed).toMatchObject({ step: 3, elapsed: 1134 });
    expect(resumed.round.deal).toEqual(round.deal);
    expect(resumed.round.hand.map((card) => card.getSnapshot())).toEqual(round.hand.map((card) => card.getSnapshot()));
    completeTour(resumed.round);
    next.finish(resumed.round, 410);
    const reload = new Progress(storage);
    expect(reload.data.current).toBe(1);
    expect(reload.data.levels).toHaveLength(2);
    expect(reload.data.levels[0].active).toBeUndefined();
    const replay = reload.enter(0, true);
    expect(replay.step).toBe(0);
    completeTour(replay.round);
    reload.finish(replay.round, 309);
    expect(reload.data.levels[0].best).toBe(410);
    expect(() => reload.enter(2)).toThrow();
  });

  it("preserves independent boards, actions and amplitudes across visits", () => {
    const storage = store();
    const p = new Progress(storage);
    const intro = p.enter(0).round;
    completeTour(intro);
    p.finish(intro, 420);
    const { round } = p.enter(1);
    round.draw();
    round.bracket("(");
    round.move(round.hand[0].id);
    round.bracket(")");
    round.act("shiftPhase");
    round.act("evolve");
    p.save(round, 4023, 0);
    const other = p.enter(0).round;
    p.save(other, 125, 1);
    p.settings(false, true);
    const reload = new Progress(storage);
    expect(reload.data).toMatchObject({ current: 0, sound: false, reduceMotion: true });
    const restored = reload.enter(1, true);
    const board = restored.round;
    expect(restored.elapsed).toBe(4023);
    expect(board.history).toEqual(round.history);
    expect(board.preview()).toEqual(round.preview());
    expect(board.selected).toBe(board.chain[1]);
    expect(board.selected.cards).toEqual(round.selected.cards);
    expect(board.cards.map((c) => c.getSnapshot())).toEqual(round.cards.map((c) => c.getSnapshot()));
    expect(board.deck).toEqual(round.deck);
    expect(board.points).toBe(17);
    expect(board.hand.map((c) => c.cards)).toEqual(round.hand.map((c) => c.cards));
    const reset = reload.enter(1);
    expect(reset.elapsed).toBe(0);
    expect(reset.round.points).toBe(20);
    expect(reset.round.deal).toEqual(round.deal);
    expect(reset.round.chain).toHaveLength(0);
  });

  it("retries a loss with the same deal and keeps the next round locked", () => {
    const storage = store();
    const p = new Progress(storage);
    const intro = p.enter(0).round;
    completeTour(intro);
    p.finish(intro, 415);
    const { round } = p.enter(1);
    round.move(round.hand.find((c) => c.cards[0] === 4)!.id);
    p.save(round, 500, 0);
    round.launch();
    expect(round.result?.outcome).toBe("low");
    p.finish(round, 0);
    const reload = new Progress(storage);
    expect(reload.data.current).toBe(1);
    expect(reload.data.levels[1].best).toBeUndefined();
    expect(() => reload.enter(2)).toThrow();
    const again = reload.enter(1, true);
    expect(again.round.chain).toHaveLength(0);
    expect(again.round.deal).toEqual(round.deal);
    expect(again.elapsed).toBe(0);
  });

  it("still works when browser storage is blocked or invalid", () => {
    const noStorage = new Progress(() => {
      throw new Error("disabled");
    });
    const { round } = noStorage.enter(0);
    noStorage.save(round, 12, 1);
    expect(noStorage.persistent).toBe(false);
    expect(noStorage.enter(0, true).step).toBe(1);
    const storage = store();
    storage().setItem("x", "{");
    expect(new Progress(storage).data.levels).toHaveLength(0);
  });
});

describe("round score", () => {
  it("counts active seconds and awards action points after the time budget runs out", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    const clock = new RoundClock();
    clock.reset(5000);
    clock.start();
    now.mockReturnValue(67000);
    clock.pause();
    now.mockReturnValue(75000);
    expect(clock.elapsed).toBe(71000);
    clock.start();
    now.mockReturnValue(76123);
    const result = scoreRound("stable", clock.elapsed, 7);
    expect(result).toEqual({ seconds: 72, timeBonus: 228, actionBonus: 70, total: 298 });
    expect(formatTime(result.seconds)).toBe("01:12");
    expect(scoreRound("stable", 299999, 0).total).toBe(1);
    expect(scoreRound("stable", 300000, 2).total).toBe(20);
    expect(scoreRound("stable", 999999, 2).total).toBe(20);
    for (const outcome of ["low", "high", "invalid"] as const) expect(scoreRound(outcome, 0, 20).total).toBe(0);
  });
});
