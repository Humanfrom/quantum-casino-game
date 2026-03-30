import { Complex } from "./complex";

interface IState {
  state: Complex[];
}

export class State implements IState {
  state: Complex[] = [];

  constructor(...args: Complex[]) {
    if (args.every((arg) => arg instanceof Complex)) {
      this.state = args;
    } else {
      throw new Error("All elements must be instances of Complex.");
    }
  }

  normalize(): Complex[] {
    const norm = Math.sqrt(
      this.state.reduce((sum, z) => sum + Complex.magnitudeSquared(z), 0),
    );

    if (norm === 0) {
      throw new Error("Cannot normalize a zero vector.");
    }

    const normalizedState = this.state.map(
      (z) => new Complex(z.re / norm, z.im / norm),
    );

    this.state = normalizedState;
    return normalizedState;
  }

  getProbabilities(): number[] {
    return this.state.map(Complex.magnitudeSquared);
  }

  applyOperator(operator: (z: Complex) => Complex): State {
    const newState = this.state.map((z) => operator(z));
    return new State(...newState);
  }

  measure(): number {
    const probabilities = this.getProbabilities();

    const r = Math.random();
    let sum = 0;

    for (let i = 0; i < probabilities.length; i++) {
      sum += probabilities[i];
      if (r < sum) return i;
    }

    return probabilities.length - 1;
  }
}
