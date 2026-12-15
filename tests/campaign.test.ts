import { describe, expect, it } from "vitest";
import { difficulty, starFor, STORY_LEVELS } from "../src/engine/game/campaign";
import { createDeal } from "../src/engine/game/round";
import { Progress } from "../src/game/progress";
import { briefings, finale } from "../src/game/story";
import { levelView, roundCount } from "../src/ui/components/campaign";
import { report } from "../src/ui/components/dialogs";
import { scoreRound } from "../src/engine/game/score";

describe("story and star catalogue", () => {
  it("has a prologue and a different transmission for each beacon", () => {
    expect(STORY_LEVELS).toBeGreaterThanOrEqual(20);
    expect(briefings).toHaveLength(STORY_LEVELS + 1);
    expect(new Set(briefings.map((b) => b.title)).size).toBe(briefings.length);
    for (const b of briefings) expect(b.message.join(" ").length).toBeGreaterThan(40);
  });
  it("keeps a star's code and colour on retries and changes both at each new level", () => {
    const codes = new Set<string>();
    for (let n = 0; n <= STORY_LEVELS + 30; n++) {
      const star = starFor(n);
      expect(starFor(n)).toEqual(star);
      expect(star.color).not.toBe(starFor(n + 1).color);
      expect(star.code).toMatch(/^QF-\d+[A-Z]$/);
      expect(codes.has(star.code)).toBe(false);
      codes.add(star.code);
    }
  });
  it("narrows the target range and opens a new family of expressions every five levels", () => {
    let previous = Infinity;
    for (let n = 1; n <= STORY_LEVELS; n++) {
      const { min, max } = createDeal(n);
      expect(max - min).toBeLessThanOrEqual(previous);
      expect(max).toBeGreaterThan(min);
      expect(difficulty(n).stage).toBe(Math.floor((n - 1) / 5));
      previous = max - min;
    }
    expect(previous).toBe(1);
  });
  it("keeps old deals, finishes the story and unlocks unlimited play without losing progress", () => {
    const deal = { input: 10, min: 42, max: 48, hand: [6, -3, "×", 12, "÷", -8, 4], deck: [] };
    const levels = Array.from({ length: STORY_LEVELS + 1 }, (_, i) => ({
      deal: i === 0 ? createDeal(0) : deal,
      best: i < STORY_LEVELS ? 340 : undefined
    }));
    let raw = JSON.stringify({ levels, current: STORY_LEVELS, sound: true, reduceMotion: false });
    const storage = () => ({
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value;
      }
    });
    const progress = new Progress(storage);
    const { round } = progress.enter(STORY_LEVELS, true);
    expect(round.deal).toEqual(deal);
    expect(() => progress.enter(STORY_LEVELS + 1)).toThrow();
    for (const i of [2, 6, 0]) round.move(round.hand.find((c) => c.cards[0] === deal.hand[i])!.id);
    round.launch();
    const score = scoreRound(round.result!.outcome, 12300, round.points);
    progress.finish(round, score.total);
    expect(report(round, score)).toContain(finale);
    const reload = new Progress(storage);
    expect(reload.data.current).toBe(STORY_LEVELS + 1);
    expect(roundCount(reload.data.current)).toContain("∞");
    expect(levelView(reload.data)).toContain(`${STORY_LEVELS} из ${STORY_LEVELS} звёзд`);
    expect(reload.enter(STORY_LEVELS + 1).round.deal.hand).toHaveLength(7);
    expect(reload.data.levels[STORY_LEVELS].best).toBe(score.total);
  });
});
