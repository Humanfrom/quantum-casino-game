import { CardStack } from "./card-stack";
import { QuantumCard } from "./quantum-card";

export class Hand extends CardStack {
  constructor(cards: QuantumCard[]) {
    super();
    this.cards = cards;
  }

  drawCurrentCard(index: number): QuantumCard | null {
    if (this.cards[index]) {
      const [card] = this.cards.splice(index, 1);
      return card;
    }
    return null;
  }
}
