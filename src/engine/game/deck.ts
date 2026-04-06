import { SUITS, RANKS } from "../../constants/card.constants";
import { getRandom, shuffle } from "../../utils";
import { State } from "../math/state";
import { Card } from "./card";
import { CardStack } from "./card-stack";
import { QuantumCard } from "./quantum-card";

const maxEntanglementCards = 5;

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
      for (const suit of SUITS) {
        cards.push(new Card(suit, rank));
      }
    }
    return cards;
  }

  fill() {
    const cards = shuffle(this.make());
    let quantumCards: QuantumCard[] = [];
    while (cards.length) {
      const i = cards.length - 1;
      const entanglement = getRandom() < 0.3 ? Math.floor(getRandom() * maxEntanglementCards) : 0;
      if (entanglement && cards.length >= entanglement) {
        const entangledCards = cards.slice(cards.length - entanglement, cards.length);
        const state = new State(entanglement);
        const newQuantumCards = entangledCards.map((_, index) => new QuantumCard(entangledCards, true, state, index));
        quantumCards = [...quantumCards, ...newQuantumCards];
        cards.length -= entanglement;
      } else {
        quantumCards.push(new QuantumCard([cards[i]]));
        cards.length--;
      }
    }
    this.cards = shuffle(quantumCards);
  }
}
