import { CardStack } from "./card-stack";
import { QuantumCard } from "./quantum-card";

export class Table extends CardStack {
  constructor(cards?: QuantumCard[]) {
    super();
    this.cards = cards ?? [];
  }

  addCard(card: QuantumCard) {
    if (card.collapse()) {
      this.cards.push(card);
      return card;
    }
    throw new Error("Card collapse failed");
  }
}
