import { missions } from "./campaign";
import { getRandom, shuffle } from "../../utils";
import type { QuantumAction, QuantumSnapshot } from "../quantum/snapshot";
import { binary, calculate, cardType, label, unary, type Bracket, type Calculation, type Card } from "./expression";
import { packFaces, QuantumCard, rollWeights, type DealtCard } from "./quantum-card";

export type Action = QuantumAction | "superpose" | "collapse";
export type Outcome = "low" | "stable" | "high" | "invalid";
export type Measurement = Calculation & { outcome: Outcome };
export type Entry = QuantumCard | Bracket;
export type History = {
  action: Action;
  before: QuantumSnapshot;
  after: QuantumSnapshot;
  from: Card[];
  to: Card[];
  atLaunch: boolean;
};
export type Deal = {
  input: number;
  min: number;
  max: number;
  hand: DealtCard[];
  deck: DealtCard[];
  weights?: Record<number, number[]>;
};
export const POINTS = 20;
const SUPERPOSED_SHARE = 2 / 3;
const HAND_SIZE = 7;

function compatible(a: Card, b: Card) {
  return a !== b && cardType(a) === cardType(b);
}

// A group consumes only the chosen faces, even when several came from one draw slot.
function takeAlternatives(face: Card, pool: DealtCard[], limit = 3): Card[] {
  const choices = new Set(pool.flat().filter((other) => compatible(face, other)));
  if (!choices.size) return [];
  const count = 1 + Math.floor(getRandom() * Math.min(limit, choices.size));
  const alternatives = shuffle([...choices]).slice(0, count);
  for (const other of alternatives) {
    const index = pool.findIndex((entry) => (Array.isArray(entry) ? entry.includes(other) : entry === other));
    const entry = pool[index];
    if (Array.isArray(entry)) pool[index] = packFaces(entry.filter((value) => value !== other));
    else pool.splice(index, 1);
  }
  return alternatives;
}

function prepareReserve(pool: Card[]): DealtCard[] {
  const prepared: DealtCard[] = [];
  const minimumGroups = Math.round(POINTS * SUPERPOSED_SHARE);
  let groups = 0;
  while (pool.length) {
    const slots = prepared.length + pool.length;
    // Retain at least 20 draws and one spare face for each group still needed.
    const spare = slots - POINTS - Math.max(0, minimumGroups - groups - 1);
    const limit = Math.min(3, spare, slots - Math.floor((groups + 1) / SUPERPOSED_SHARE));
    if (limit < 1) break;
    const face = pool.pop()!;
    const alternatives = takeAlternatives(face, pool, limit);
    if (alternatives.length) groups++;
    prepared.push(packFaces([face, ...alternatives]));
  }
  return shuffle([...prepared, ...pool]);
}

export function createDeal(round: number): Deal {
  const deck: Card[] = [...Array.from({ length: 41 }, (_, i) => i - 20), ...binary, ...binary, ...unary, ...unary];
  if (round === 0) {
    // The tour draws +4. Every branch of 10 × 4 + {2, 5, 8} is in range.
    const hand: DealtCard[] = ["×", [2, 5, 8], [-3, 1], 6, ["÷", "−"], [12, -8], [9, 11]];
    for (const face of [...hand.flat(), 4]) deck.splice(deck.indexOf(face), 1);
    return { input: 10, min: 42, max: 48, hand, deck: [...prepareReserve(shuffle(deck)), 4] };
  }
  const mission = missions[round];
  let input = 10,
    min = 42,
    max = 48;
  let hand: Card[] = [6, -3, "×", 12, "÷", -8, 4];
  if (mission) {
    ({ input, min, max } = mission);
    hand = [...mission.solution];
  } else if (round > 1) {
    // Round two and the endless mode retain their generated challenges.
    input = 6 + Math.floor(getRandom() * 13);
    const factor = 3 + Math.floor(getRandom() * 6);
    const offset = 1 + Math.floor(getRandom() * 12);
    const signed = getRandom() < 0.5 ? -offset : offset + 8;
    const width = round === 2 ? 6 : 1;
    const recipes: Card[][] = [
      ["×", factor, signed],
      ["×", factor, offset + 8]
    ];
    if (round !== 2)
      recipes.push(
        ["−", -factor, "×", offset + 8],
        ["×", factor, 9, "√"],
        ["x²", "÷", factor, signed],
        ["×", factor, 16, "log₂"],
        ["×", factor, 2, "^", 3],
        ["×", factor, 16, "÷", 2],
        ["−", -factor, "×", 9, "√"]
      );
    const options = recipes.filter((tokens) => {
      if (new Set(tokens).size !== tokens.length) return false;
      const value = calculate([input, ...tokens]).value;
      return value !== null && value > input + 8 && value <= 199;
    });
    hand = shuffle(options)[0];
    const solution = calculate([input, ...hand]).value!;
    min = Math.floor(solution) - Math.floor(getRandom() * width);
    max = min + width;
  }
  if (round > 1) {
    if (!hand.some((face) => cardType(face) === "unary")) hand.push(shuffle(unary)[0]);
    if (hand.filter((face) => cardType(face) === "binary").length < 2)
      hand.push(shuffle(binary.filter((op) => !hand.includes(op)))[0]);
  }
  for (const face of hand) {
    const index = deck.indexOf(face);
    if (index === -1) throw new Error("Карта уже выдана");
    deck.splice(index, 1);
  }
  while (hand.length < HAND_SIZE) {
    const next = shuffle(deck.filter((face) => typeof face === "number"))[0];
    hand.push(deck.splice(deck.indexOf(next), 1)[0]);
  }
  // Keep two cards certain and make the rest available as possible outcomes.
  const fixedCount = HAND_SIZE - Math.round(HAND_SIZE * SUPERPOSED_SHARE);
  const anchors =
    round === 1
      ? ["×", 4]
      : mission && mission.solution.length <= 2
        ? [hand[0], hand[HAND_SIZE - 1]]
        : hand.slice(0, fixedCount);
  const pool = shuffle(deck);
  const startingHand = hand.map((face) =>
    anchors.includes(face) ? face : packFaces([face, ...takeAlternatives(face, pool)])
  );
  return { input, min, max, hand: round === 1 ? startingHand : shuffle(startingHand), deck: prepareReserve(pool) };
}

export function outcome(value: number | null, { min, max }: Deal): Outcome {
  if (value === null) return "invalid";
  const tolerance = 1e-12 * Math.max(1, Math.abs(min), Math.abs(max));
  if (value < min - tolerance) return "low";
  return value > max + tolerance ? "high" : "stable";
}

export function describe(card: QuantumCard) {
  return card.cards.map(label).join(" | ");
}

export class Round {
  readonly deck: DealtCard[];
  readonly hand: QuantumCard[];
  readonly chain: Entry[] = [];
  readonly history: History[] = [];
  selected: QuantumCard;
  points = POINTS;
  result: Measurement | null = null;

  constructor(
    readonly number = 1,
    readonly deal = createDeal(number)
  ) {
    this.deck = [...deal.deck];
    this.hand = deal.hand.map((entry, i) => this.dealCard(entry, i));
    this.selected = this.hand.find((card) => card.isSuperposed) ?? this.hand[0];
  }

  private dealCard(entry: DealtCard, slot: number) {
    if (!Array.isArray(entry)) return QuantumCard.fromDeal(entry);
    // Remember the initial roll on first use so retries and tutorial replay
    // rebuild the same state without storing amplitudes for unused slots.
    const weights = (this.deal.weights ??= {});
    weights[slot] ??= rollWeights();
    return QuantumCard.fromDeal(entry, weights[slot]);
  }

  get cards() {
    return [...this.hand, ...this.chain.filter((item) => item instanceof QuantumCard)];
  }

  get uncertain() {
    return this.chain.some((item) => item instanceof QuantumCard && item.isSuperposed);
  }

  // Leading opening brackets enclose the energy input itself.
  get inputIndex() {
    const index = this.chain.findIndex((entry) => entry !== "(");
    return index < 0 ? this.chain.length : index;
  }

  get circuit(): (Entry | number)[] {
    const tokens: (Entry | number)[] = [...this.chain];
    tokens.splice(this.inputIndex, 0, this.deal.input);
    return tokens;
  }

  preview(): Calculation {
    // Minus can also act on a single operand. Try it wherever available so
    // syntax checks never reject a playable branch due to the order of faces.
    const tokens = this.circuit.map((entry) =>
      entry instanceof QuantumCard ? (entry.cards.includes("−") ? "−" : entry.cards[0]) : entry
    );
    const result = calculate(tokens);
    if (!this.uncertain) return result;
    const requiresMinus =
      !result.syntaxError &&
      this.chain.some((entry) => entry instanceof QuantumCard && entry.isSuperposed && entry.cards.includes("−")) &&
      calculate(
        this.circuit.map((entry) =>
          entry instanceof QuantumCard ? (entry.cards.find((face) => face !== "−") ?? "−") : entry
        )
      ).syntaxError;
    const formula = this.circuit
      .map((entry) =>
        entry instanceof QuantumCard ? (entry.isSuperposed ? "[" + describe(entry) + "]" : describe(entry)) : entry
      )
      .join(" ");
    return {
      formula,
      value: null,
      error: result.syntaxError ? result.error : undefined,
      syntaxError: result.syntaxError,
      warning: requiresMinus ? "Для смены знака нужен исход −" : undefined
    };
  }

  select(id: string) {
    const card = this.cards.find((item) => item.id === id);
    if (card) this.selected = card;
  }

  move(id: string) {
    if (this.result) return;
    const index = this.hand.findIndex((card) => card.id === id);
    if (index < 0) {
      const position = this.chain.findIndex((item) => item instanceof QuantumCard && item.id === id);
      this.remove(position);
    } else {
      this.selected = this.hand.splice(index, 1)[0];
      this.chain.push(this.selected);
    }
  }

  bracket(mark: Bracket) {
    if (this.result) return;
    if (this.chain.length >= 100) return "Слишком длинный контур";
    if (mark === ")" && this.balance <= 0) return "Сначала откройте скобку";
    this.chain.push(mark);
  }

  get balance() {
    return this.chain.reduce((n, item) => n + (item === "(" ? 1 : item === ")" ? -1 : 0), 0);
  }

  remove(index = this.chain.length - 1) {
    if (this.result || index < 0) return;
    const [item] = this.chain.splice(index, 1);
    if (item instanceof QuantumCard) {
      this.selected = item;
      this.hand.push(item);
    }
  }

  clear() {
    if (this.result) return;
    while (this.chain.length) this.remove(0);
  }

  draw() {
    if (this.result) return "Раунд завершён";
    if (!this.points) return "Очки закончились. Соберите контур из доступных карт";
    const face = this.deck.pop();
    if (face === undefined) return "Колода пуста";
    this.selected = this.dealCard(face, this.deal.hand.length + this.deck.length);
    this.hand.push(this.selected);
    this.points--;
  }

  restriction(action: Action) {
    if (this.result) return "Раунд завершён";
    if (!this.points) return "Очки закончились. Выкладка и запуск бесплатны";
    if (action === "superpose") {
      if (this.selected.isSuperposed) return "Карта уже в суперпозиции";
      if (!this.deck.flat().some((other) => compatible(this.selected.cards[0], other)))
        return "Нет совместимых карт в колоде";
    } else if (!this.selected.isSuperposed) return "Сначала переведите карту в суперпозицию";
  }

  act(action: Action) {
    const issue = this.restriction(action);
    if (issue) return issue;
    this.apply(this.selected, action, false);
    this.points--;
  }

  private apply(card: QuantumCard, action: Action, atLaunch: boolean) {
    const before = card.getSnapshot(),
      from = [...card.cards];
    switch (action) {
      case "superpose": {
        card.superpose(...takeAlternatives(from[0], this.deck));
        break;
      }
      case "collapse":
        card.collapse();
        break;
      case "shiftPhase":
        card.shiftPhase();
        break;
      case "evolve":
        card.evolve();
        break;
    }
    this.history.unshift({ action, from, to: [...card.cards], before, after: card.getSnapshot(), atLaunch });
  }

  launch() {
    if (this.result) return "Раунд завершён";
    if (!this.chain.some((item) => item instanceof QuantumCard)) return "Добавьте хотя бы одну карту в контур";
    const { error } = this.preview();
    if (error) return error;
    for (const card of this.cards) if (card.isSuperposed) this.apply(card, "collapse", true);
    const measurement = this.preview();
    this.result = { ...measurement, outcome: outcome(measurement.value, this.deal) };
  }
}
