import { isLanguage, t, type Language } from "../i18n";
import { missions } from "../engine/game/campaign";
import { binary, cardType, unary, type Card } from "../engine/game/expression";
import { packFaces, QuantumCard, type DealtCard } from "../engine/game/quantum-card";
import { createDeal, POINTS, Round, updateOpening, type Deal, type History } from "../engine/game/round";
import { State } from "../engine/math/state";
import type { ComplexValue, QuantumSnapshot } from "../engine/quantum/snapshot";

const KEY = "quantum-fusion.v1";

type SavedCard = { faces: DealtCard; amplitudes?: ComplexValue[] };
type Board = {
  hand: SavedCard[];
  chain: (SavedCard | "(" | ")")[];
  deck: DealtCard[];
  selected: number;
  points: number;
  history: History[];
};
type Level = { deal: Deal; best?: number; active?: { elapsed: number; step: number; board?: Board } };
type Profile = {
  language?: Language;
  levels: Level[];
  current: number;
  sound: boolean;
  reduceMotion: boolean;
};

function saveCard(card: QuantumCard): SavedCard {
  return { faces: packFaces(card.cards), amplitudes: card.isSuperposed ? card.getSnapshot().amplitudes : undefined };
}

function saveBoard(round: Round): Board {
  return {
    hand: round.hand.map(saveCard),
    chain: round.chain.map((item) => (typeof item === "string" ? item : saveCard(item))),
    deck: [...round.deck],
    selected: round.cards.indexOf(round.selected),
    points: round.points,
    history: [...round.history]
  };
}

// Only known mathematical tokens may reach the HUD from local storage.
const isFace = (value: Card) =>
  typeof value === "number"
    ? Number.isInteger(value) && Math.abs(value) <= 20
    : [...binary, ...unary].some((op) => op === value);
const isEntry = (value: DealtCard) =>
  Array.isArray(value)
    ? value.length >= 2 && value.length <= 4 && new Set(value).size === value.length && value.every(isFace)
    : isFace(value);
const integer = (n: number) => Number.isSafeInteger(n) && n >= 0;
const validSnapshot = (s: QuantumSnapshot) =>
  s.amplitudes.every((a) => Number.isFinite(a.re) && Number.isFinite(a.im)) && s.probabilities.every(Number.isFinite);

// A legacy + could share a card with binary operators. Its replacement, !,
// must be separate. Keep the other outcomes and their relative amplitudes.
function separateFactorial(entry: DealtCard, reserve: DealtCard[], amplitudes?: ComplexValue[]) {
  if (!Array.isArray(entry) || !entry.includes("!") || !entry.some((face) => cardType(face) === "binary")) return entry;
  const index = entry.indexOf("!");
  reserve.unshift("!");
  amplitudes?.splice(index, 1);
  return packFaces(entry.filter((face) => face !== "!"));
}

function upgradeDeck(deck: DealtCard[]) {
  const extra: DealtCard[] = [];
  const entries = deck.map((entry) => separateFactorial(entry, extra));
  return [...extra, ...entries];
}

function restoreCard({ faces, amplitudes }: SavedCard) {
  if (!isEntry(faces)) throw new Error(t("invalidCard"));
  if (!Array.isArray(faces)) return QuantumCard.fromDeal(faces);
  if (!amplitudes?.every((a) => Number.isFinite(a.re) && Number.isFinite(a.im)))
    throw new Error(t("missingAmplitudes"));
  return new QuantumCard([...faces], true, new State(faces.length, amplitudes));
}

function restoreBoard(round: Round, board: Board) {
  if (
    !integer(board.points) ||
    board.points > POINTS ||
    !board.deck.every(isEntry) ||
    board.chain.length > 130 ||
    !board.history.every(
      (e) => e.from.every(isFace) && e.to.every(isFace) && validSnapshot(e.before) && validSnapshot(e.after)
    )
  ) {
    throw new Error(t("invalidSave"));
  }
  board.deck = upgradeDeck(board.deck);
  for (const card of [...board.hand, ...board.chain]) {
    if (typeof card !== "string") card.faces = separateFactorial(card.faces, board.deck, card.amplitudes);
  }
  round.hand.splice(0, round.hand.length, ...board.hand.map(restoreCard));
  round.chain.push(...board.chain.map((item) => (item === "(" || item === ")" ? item : restoreCard(item))));
  round.deck.splice(0, round.deck.length, ...board.deck);
  round.points = board.points;
  round.selected = round.cards[board.selected];
  if (!round.selected) throw new Error(t("noSelection"));
  round.history.push(...board.history);
}

function readProfile(raw: string): Profile {
  const data: Profile = JSON.parse(raw, (_, value) => (value === "+" ? "!" : value));
  if (
    !Array.isArray(data.levels) ||
    !integer(data.current) ||
    data.current >= Math.max(1, data.levels.length) ||
    !data.levels.every(
      ({ deal, best }) =>
        integer(deal.input) &&
        Number.isSafeInteger(deal.min) &&
        Number.isSafeInteger(deal.max) &&
        deal.min <= deal.max &&
        deal.hand.length === 7 &&
        deal.hand.every(isEntry) &&
        deal.deck.every(isEntry) &&
        (best === undefined || integer(best))
    ) ||
    typeof data.sound !== "boolean" ||
    typeof data.reduceMotion !== "boolean"
  )
    throw new Error(t("invalidProfile"));
  if (!isLanguage(data.language)) delete data.language;
  for (const [number, level] of data.levels.entries()) {
    const mission = missions[number];
    const { deal } = level;
    if (mission && (mission.input !== deal.input || mission.min !== deal.min || mission.max !== deal.max)) {
      // The old board solves a different puzzle. Keep unlocks and records.
      level.deal = createDeal(number);
      delete level.active;
      continue;
    }
    deal.deck = upgradeDeck(deal.deck);
    deal.hand = deal.hand.map((entry) => separateFactorial(entry, deal.deck));
    const { weights } = level.deal;
    if (
      !weights ||
      typeof weights !== "object" ||
      Array.isArray(weights) ||
      !Object.values(weights).every(
        (row) =>
          Array.isArray(row) && row.length === 4 && new Set(row).size === 4 && row.every((w) => integer(w) && w > 0)
      )
    )
      delete level.deal.weights;
    const a = level.active;
    if (a && (!integer(a.step) || !Number.isFinite(a.elapsed) || a.elapsed < 0)) delete level.active;
  }
  return data;
}

export class Progress {
  private profile: Profile = { levels: [], current: 0, sound: true, reduceMotion: false };
  persistent = true;
  constructor(private storage: () => Pick<Storage, "getItem" | "setItem"> = () => window.localStorage) {
    try {
      const raw = this.storage().getItem(KEY);
      if (raw) this.profile = readProfile(raw);
    } catch {
      this.persistent = false;
    }
  }

  get data(): Readonly<Profile> {
    return this.profile;
  }

  private write() {
    try {
      this.storage().setItem(KEY, JSON.stringify(this.profile));
      this.persistent = true;
    } catch {
      this.persistent = false;
    }
  }

  settings(sound: boolean, reduceMotion: boolean) {
    Object.assign(this.profile, { sound, reduceMotion });
    this.write();
  }

  setLanguage(language: Language) {
    this.profile.language = language;
    this.write();
  }

  // The level list grows only on victory. Replaying an earlier level never
  // discards a later deal or its record.
  enter(number: number, resume = false) {
    const p = this.profile;
    if (!integer(number) || number >= Math.max(1, p.levels.length)) throw new Error(t("levelLocked"));
    if (!p.levels.length) p.levels.push({ deal: createDeal(0) });
    const level = p.levels[number];
    p.current = number;
    // A paid action commits the player to this deal until the next retry.
    if (!resume || !level.active?.board || level.active.board.points === POINTS) {
      const deal = updateOpening(number, level.deal);
      if (deal !== level.deal) {
        level.deal = deal;
        delete level.active;
      }
    }
    const active = resume ? level.active : undefined;
    const round = new Round(number, level.deal);
    if (active?.board && number !== 0) {
      try {
        restoreBoard(round, active.board);
      } catch {
        delete level.active;
        level.deal = updateOpening(number, level.deal);
        return { round: new Round(number, level.deal), elapsed: 0, step: 0 };
      }
    }
    return { round, elapsed: active?.elapsed ?? 0, step: active?.step ?? 0 };
  }

  save(round: Round, elapsed: number, step: number) {
    if (round.result) return;
    this.profile.levels[round.number].active = {
      elapsed,
      step,
      board: round.number === 0 ? undefined : saveBoard(round)
    };
    this.write();
  }

  finish(round: Round, score: number) {
    const p = this.profile;
    if (!round.result) return;
    delete p.levels[round.number].active;
    if (round.result.outcome === "stable") {
      const level = p.levels[round.number];
      level.best = Math.max(score, level.best ?? 0);
      p.current = round.number + 1;
      if (p.current === p.levels.length) p.levels.push({ deal: createDeal(p.current) });
    }
    this.write();
  }
}
