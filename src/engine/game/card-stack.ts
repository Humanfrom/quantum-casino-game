import { QuantumCard } from "./quantum-card";

export class CardStack {
  cards: QuantumCard[] = [];

  addCard(card: QuantumCard) {
    const i = this.cards.push(card) - 1;
    return this.cards[i];
  }

  drawCard() {
    return this.cards.pop();
  }

  showCards() {
    return this.cards;
  }
}
