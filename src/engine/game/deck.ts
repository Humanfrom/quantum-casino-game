import { SUITS, RANKS } from "../../constants/card.constants";
import { getRandom, shuffle } from "../../utils";
import { State } from "../math/state";
import { Card } from "./card";
import { CardStack } from "./card-stack";
import { QuantumCard } from "./quantum-card";

export const ENTANGLED_CARDS_PER_DECK = 50;
export const ENTANGLEMENT_GROUP_SIZES = [2, 3, 4, 5, 6, 7] as const;

/** Every deck contains several different connection counts, with no singleton groups. */
const entanglementGroups = (): number[] => {
  const sizes: number[] = [...ENTANGLEMENT_GROUP_SIZES];
  let remaining = ENTANGLED_CARDS_PER_DECK - sizes.reduce((sum, size) => sum + size, 0);
  while (remaining > 0) {
    const maximum = Math.min(7, remaining);
    let size = 2 + Math.floor(getRandom() * (maximum - 1));
    if (remaining - size === 1) size += size < maximum ? 1 : -1;
    sizes.push(size);
    remaining -= size;
  }
  return shuffle(sizes);
};

type TDeckOptions = {
  fill?: boolean;
  cards?: QuantumCard[];
};

export class Deck extends CardStack {
  constructor({ fill, cards }: TDeckOptions) {
    super();
    if (cards) {
      this.cards = cards;
    } else if (fill) {
      this.fill();
    }
  }

  make(): Card[] {
    const cards: Card[] = [];
    for (const rank of RANKS) {
      for (const suit of SUITS) cards.push(new Card(suit, rank));
    }
    return cards;
  }

  fill() {
    const cards = shuffle(this.make());
    const carriers: QuantumCard[] = [];
    for (const size of entanglementGroups()) {
      const candidates = cards.splice(0, size);
      const state = new State(size);
      carriers.push(...candidates.map((_, index) => new QuantumCard(candidates, true, state, index)));
    }
    carriers.push(...cards.map((card) => new QuantumCard([card])));
    this.cards = shuffle(carriers);
  }
}
