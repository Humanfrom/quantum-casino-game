import { calculate, type Bracket, type Card, type Token } from "./expression";
import type { DealtCard } from "./quantum-card";

export type Target = { input: number; min: number; max: number };
export type Outcome = "low" | "stable" | "high" | "invalid";

export function outcome(value: number | null, { min, max }: Target): Outcome {
  if (value === null) return "invalid";
  const tolerance = 1e-12 * Math.max(1, Math.abs(min), Math.abs(max));
  if (value < min - tolerance) return "low";
  return value > max + tolerance ? "high" : "stable";
}

type Slot = DealtCard | Bracket;
const firstFace = (slot: Slot) => (Array.isArray(slot) ? slot[0] : slot);
const canEnd = (slot: Slot) => {
  const face = firstFace(slot);
  return face !== "×" && face !== "÷" && face !== "^";
};

// Each expression starts with a bare card or a parenthesized prefix.
// Wrapping an entire group again has no effect. Wrapping a single number
// inside a longer expression does matter, since (a)(b) multiplies.
function* groupings(cards: DealtCard[], allowOuter = false): Generator<Slot[]> {
  if (!cards.length) {
    yield [];
    return;
  }
  const [head, ...rest] = cards;
  const first = firstFace(head);
  for (const tail of groupings(rest, true)) yield [head, ...tail];
  if (typeof first !== "number" && first !== "−") return;
  const limit = allowOuter ? cards.length : cards.length - 1;
  for (let end = 1; end <= limit; end++) {
    if (!canEnd(cards[end - 1]) || (end === 1 && first === "−")) continue;
    for (const inside of groupings(cards.slice(0, end))) {
      for (const tail of groupings(cards.slice(end), true)) yield ["(", ...inside, ")", ...tail];
    }
  }
}

// A shortcut must work with the same ordering and brackets for every
// measurement. As soon as one branch misses, the player is taking a risk.
function winsEveryTime(target: Target, slots: Slot[], tokens: Token[] = []): boolean {
  if (tokens.length === slots.length) return outcome(calculate(tokens).value, target) === "stable";
  const slot = slots[tokens.length];
  const faces = Array.isArray(slot) ? slot : [slot];
  return faces.every((face) => winsEveryTime(target, slots, [...tokens, face]));
}

function winningOrder(target: Target, cards: DealtCard[]) {
  if (!canEnd(cards[cards.length - 1])) return false;
  for (const slots of groupings([target.input, ...cards])) {
    if (winsEveryTime(target, slots)) return true;
  }
  return false;
}

export function shortcut(target: Target, card: DealtCard, others: DealtCard[]) {
  return (
    winningOrder(target, [card]) ||
    others.some((other) => winningOrder(target, [card, other]) || winningOrder(target, [other, card]))
  );
}

// Only the small set of initially certain cards is searched. As at launch,
// the input alone is never a solution, even when already inside the target.
export function canSolve(target: Target, certain: Card[]): boolean {
  function search(used: Card[], left: Card[]): boolean {
    if (used.length && winningOrder(target, used)) return true;
    return left.some((face, i) =>
      search(
        [...used, face],
        left.filter((_, j) => j !== i)
      )
    );
  }
  return search([], certain);
}

// Prefer useful recipe cards, but discard a combination as soon as any
// subset of it wins. The remaining recipe faces will be quantum outcomes.
export function chooseCertain(target: Target, candidates: Card[], count: number): Card[] | undefined {
  function choose(start: number, chosen: Card[]): Card[] | undefined {
    if (chosen.length === count) return chosen;
    for (let i = start; i <= candidates.length - (count - chosen.length); i++) {
      const next = [...chosen, candidates[i]];
      if (canSolve(target, next)) continue;
      const found = choose(i + 1, next);
      if (found) return found;
    }
  }
  return choose(0, []);
}
