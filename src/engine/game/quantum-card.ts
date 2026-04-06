import type { State } from "../math/state";
import { Card } from "./card";

interface IQuantumCard {
  cards: Card[];
  isEntangled: boolean;
  state: State | null;
}

export class QuantumCard implements IQuantumCard {
  constructor(
    public cards: Card[],
    public isEntangled: boolean = false,
    public state: State | null = null,
    public index: number = 0
  ) {}

  collapse() {
    if (this.state) {
      const measurement = this.state.measure();
      const i = measurement.indexOf(this.index);
      if (i !== -1 && this.cards.length === measurement.length) {
        this.cards = [this.cards[i]];
        this.isEntangled = false;
      } else {
        return false;
      }
    }
    return false;
  }
}
