import * as random from "../src/utils";
import { formatRange, type Card } from "../src/engine/game/expression";
import { describe, expect, it, vi } from "vitest";
import { missions, starFor, STORY_LEVELS } from "../src/engine/game/campaign";
import { createDeal, outcome, Round } from "../src/engine/game/round";
import { Progress } from "../src/game/progress";
import { briefings, finale } from "../src/game/story";
import { briefingView, levelView, roundCount } from "../src/ui/components/campaign";
import { report } from "../src/ui/components/dialogs";
import { scoreRound } from "../src/engine/game/score";

const targets = [
  [3, 19, 360, 384],
  [4, 240, -20, 20],
  [5, 700, 12000, 13000],
  [6, 101, 140, 155],
  [7, 2, 1000, 1100],
  [8, 0, 470, 600],
  [9, 1000, -250, -200],
  [10, 14, 18000, 20000],
  [11, 900, -10, 10],
  [12, 0, 20000, 22000],
  [13, 20, 0, 10],
  [14, 73, 20, 25],
  [15, 4, -108, -100],
  [16, 28000, 200, 300],
  [17, 146, 145, 150],
  [18, 12, 990, 1010],
  [19, 2, 9, 11],
  [20, 0, 1000, 1010]
];

function launchBranch(round: Round, faces: readonly Card[]) {
  for (const face of faces) round.move(round.hand.find((card) => card.cards[0] === face)!.id);
  expect(round.uncertain).toBe(true);
  const rng = vi.spyOn(random, "getRandom").mockReturnValue(0);
  try {
    expect(round.launch()).toBeUndefined();
    expect(round.result?.outcome).toBe("stable");
  } finally {
    rng.mockRestore();
  }
}

describe("story and star catalogue", () => {
  it("has a prologue and a different transmission for each beacon", () => {
    expect(STORY_LEVELS).toBeGreaterThanOrEqual(20);
    for (const story of Object.values(briefings)) {
      expect(story).toHaveLength(STORY_LEVELS + 1);
      expect(new Set(story.map((b) => b.title)).size).toBe(story.length);
      for (const b of story) expect(b.message.join(" ").length).toBeGreaterThan(40);
    }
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
  it.each(targets)("deals a winning branch and the correct briefing in round %i", (number, input, min, max) => {
    const round = new Round(number);
    expect(round.deal).toMatchObject({ input, min, max });
    expect(briefingView(number)).toContain(formatRange(min, max));
    expect([min - 1, min, max, max + 1].map((x) => outcome(x, round.deal))).toEqual([
      "low",
      "stable",
      "stable",
      "high"
    ]);
    expect(round.launch()).toBeTruthy();
    launchBranch(round, missions[number]!.solution);
  });
  it("upgrades old targets, keeps other levels and unlocks free play on victory", () => {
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
    expect(progress.data.levels[1].deal).toEqual(deal);
    expect(progress.data.levels[19].best).toBe(340);
    expect(round.deal).toMatchObject({ input: 0, min: 1000, max: 1010 });
    expect(() => progress.enter(STORY_LEVELS + 1)).toThrow();
    launchBranch(round, [10, "^", 3]);
    const score = scoreRound(round.result!.outcome, 12300, round.points);
    progress.finish(round, score.total);
    expect(report(round, score)).toContain(finale.en);
    const reload = new Progress(storage);
    expect(reload.data.current).toBe(STORY_LEVELS + 1);
    expect(roundCount(reload.data.current)).toContain("∞");
    expect(levelView(reload.data)).toContain(`${STORY_LEVELS} of ${STORY_LEVELS} stars`);
    expect(reload.enter(STORY_LEVELS + 1).round.deal.hand).toHaveLength(7);
    expect(reload.data.levels[STORY_LEVELS].best).toBe(score.total);
  });
});
