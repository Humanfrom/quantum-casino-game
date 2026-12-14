import type { State } from "../math/state";
import { rotateSnapshot, snapshotFromAmplitudes } from "../quantum/model";
import type { QuantumAction, QuantumSnapshot } from "../quantum/snapshot";
import { Card } from "./card";

let nextQuantumCardId = 1;

export class QuantumCard {
  constructor(
    public cards: Card[],
    public isEntangled = false,
    public state: State | null = null,
    public index = 0,
    public id = `qc-${nextQuantumCardId++}`
  ) {}

  collapse(): boolean {
    if (!this.state || !this.isEntangled) return this.cards.length === 1;
    const measuredCardIndex = this.state.measure()[this.index];
    if (measuredCardIndex === undefined || measuredCardIndex >= this.cards.length) return false;
    this.cards = [this.cards[measuredCardIndex]];
    this.isEntangled = false;
    return true;
  }

  shiftPhase(angle?: number): boolean {
    if (!this.isEntangled || !this.state || this.state.collapsed) return false;
    this.state.shiftPhase(angle);
    return true;
  }

  evolve(step?: number): boolean {
    if (!this.isEntangled || !this.state || this.state.collapsed) return false;
    this.state.evolve(step);
    return true;
  }

  getSnapshot(): QuantumSnapshot {
    if (!this.state || !this.isEntangled) return snapshotFromAmplitudes([{ re: 1, im: 0 }], true);
    return rotateSnapshot(this.state.snapshot(), this.index);
  }

  preview(action: QuantumAction, parameter?: number): QuantumSnapshot {
    if (!this.state || !this.isEntangled) return this.getSnapshot();
    return rotateSnapshot(this.state.preview(action, parameter), this.index);
  }

  getProbabilities(): number[] {
    return this.getSnapshot().probabilities;
  }
}
