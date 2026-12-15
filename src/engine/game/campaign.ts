import type { Card } from "./expression";

// Round zero is a separate guided simulation. The generator continues after the story.
export const STORY_LEVELS = 20;

// These cards must be available in the starting hand. They are one possible
// solution, not a restriction on what the player may build.
type Mission = { input: number; min: number; max: number; solution: readonly Card[] };
export const missions: Partial<Record<number, Mission>> = {
  3: { input: 19, min: 360, max: 384, solution: ["x²"] },
  4: { input: 240, min: -20, max: 20, solution: ["÷", 15] },
  5: { input: 700, min: 12000, max: 13000, solution: ["×", 18] },
  6: { input: 101, min: 140, max: 155, solution: [7, "x²"] },
  7: { input: 2, min: 1000, max: 1100, solution: ["^", 10] },
  8: { input: 0, min: 470, max: 600, solution: [5, "!", "×", 4] },
  9: { input: 1000, min: -250, max: -200, solution: ["÷", -4] },
  10: { input: 14, min: 18000, max: 20000, solution: ["×", 11, "^", 3] },
  11: { input: 900, min: -10, max: 10, solution: ["√", -20] },
  12: { input: 0, min: 20000, max: 22000, solution: [8, "!", "÷", 2] },
  13: { input: 20, min: 0, max: 10, solution: ["log₂"] },
  14: { input: 73, min: 20, max: 25, solution: ["÷", 3] },
  15: { input: 4, min: -108, max: -100, solution: ["×", 5, "x²", "−"] },
  16: { input: 28000, min: 200, max: 300, solution: ["÷", 10, "x²"] },
  17: { input: 146, min: 145, max: 150, solution: [2] },
  18: { input: 12, min: 990, max: 1010, solution: ["x²", "×", 7] },
  19: { input: 2, min: 9, max: 11, solution: ["^", 3, 2] },
  20: { input: 0, min: 1000, max: 1010, solution: [10, "^", 3] }
};

// Colours describe the plasma. The magnetic shield keeps its own blue emission.
const spectra = [
  ["K", "#ff8228"],
  ["B", "#81baff"],
  ["M", "#ff4934"],
  ["F", "#fff3c7"],
  ["O", "#6394ff"],
  ["G", "#ffc641"],
  ["A", "#d9e7ff"]
] as const;

export function starFor(round: number) {
  const [spectrum, color] = spectra[round % spectra.length];
  return { code: `QF-${137 + round * 37}${spectrum}`, color };
}
