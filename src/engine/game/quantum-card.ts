import { State } from "../math/state";
import { shuffle } from "../../utils";
import { rotateSnapshot, snapshotFromAmplitudes } from "../quantum/model";
import type { QuantumAction, QuantumSnapshot } from "../quantum/snapshot";
import type { Card } from "./expression";

let nextQuantumCardId = 1;

export type DealtCard = Card | [Card, Card] | [Card, Card, Card] | [Card, Card, Card, Card];

// Sample without replacement so even the rounded percentages differ. A positive
// lower bound keeps every branch playable. State normalizes the amplitudes.
const weights = Array.from({ length: 22 }, (_, i) => i + 3);
export const rollWeights = () => shuffle(weights).slice(0, 4);

export function packFaces(faces: Card[]): DealtCard {
  switch (faces.length) {
    case 1:
      return faces[0];
    case 2:
      return [faces[0], faces[1]];
    case 3:
      return [faces[0], faces[1], faces[2]];
    case 4:
      return [faces[0], faces[1], faces[2], faces[3]];
    default:
      throw new Error("У карты должно быть от одного до четырёх исходов");
  }
}

export class QuantumCard {
  constructor(
    public cards: Card[],
    public isSuperposed = false,
    public state: State | null = null,
    public index = 0,
    public id = `qc-${nextQuantumCardId++}`
  ) {}

  static fromDeal(entry: DealtCard, initialWeights?: number[]): QuantumCard {
    if (!Array.isArray(entry)) return new QuantumCard([entry]);
    const card = new QuantumCard([entry[0]]);
    card.prepare(entry, initialWeights);
    return card;
  }

  superpose(...alternatives: Card[]) {
    const faces = packFaces([this.cards[0], ...alternatives]);
    if (!Array.isArray(faces)) throw new Error("Нужен хотя бы один дополнительный исход");
    this.prepare(faces);
  }

  private prepare(faces: Card[], initialWeights = rollWeights()) {
    this.cards = faces;
    // The Born probability is the square of the magnitude.
    this.state = new State(
      faces.length,
      faces.map((_, i) => {
        const phase = (Math.PI * i) / faces.length;
        const magnitude = Math.sqrt(initialWeights[i]);
        return { re: magnitude * Math.cos(phase), im: magnitude * Math.sin(phase) };
      })
    );
    this.index = 0;
    this.isSuperposed = true;
  }

  collapse(): boolean {
    if (!this.state || !this.isSuperposed) return this.cards.length === 1;
    const measuredCardIndex = this.state.measure()[this.index];
    if (measuredCardIndex === undefined || measuredCardIndex >= this.cards.length) return false;
    this.cards = [this.cards[measuredCardIndex]];
    this.isSuperposed = false;
    return true;
  }

  shiftPhase(angle?: number): boolean {
    if (!this.isSuperposed || !this.state || this.state.collapsed) return false;
    this.state.shiftPhase(angle);
    return true;
  }

  evolve(step?: number): boolean {
    if (!this.isSuperposed || !this.state || this.state.collapsed) return false;
    this.state.evolve(step);
    return true;
  }

  getSnapshot(): QuantumSnapshot {
    if (!this.state || !this.isSuperposed) return snapshotFromAmplitudes([{ re: 1, im: 0 }], true);
    return rotateSnapshot(this.state.snapshot(), this.index);
  }

  preview(action: QuantumAction, parameter?: number): QuantumSnapshot {
    if (!this.state || !this.isSuperposed) return this.getSnapshot();
    return rotateSnapshot(this.state.preview(action, parameter), this.index);
  }

  getProbabilities(): number[] {
    return this.getSnapshot().probabilities;
  }
}
