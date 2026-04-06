import { getRandom } from "../../utils";
import { createHamiltonian, getEvolutionMatrix } from "../../utils/operators";
import { Complex } from "./complex";

export class State {
  private amplitudes: Complex[] = [];
  private indices: number[] = [];

  public collapsed: boolean = false;

  constructor(count: number) {
    if (!count) {
      throw new Error("Количество амплитуд должно быть больше нуля.");
    }
    for (let i = 0; i < count; i++) {
      this.amplitudes.push(new Complex(getRandom(), getRandom()));
    }
    this.normalize();
  }

  normalize(): Complex[] {
    const norm = Math.sqrt(this.amplitudes.reduce((sum, z) => sum + Complex.magnitudeSquared(z), 0));

    if (norm === 0) {
      throw new Error("Cannot normalize a zero vector.");
    }

    const normalizedState = this.amplitudes.map((z) => new Complex(z.re / norm, z.im / norm));

    this.amplitudes = normalizedState;
    return normalizedState;
  }

  getProbabilities(): number[] {
    return this.amplitudes.map(Complex.magnitudeSquared);
  }

  applyMatrix(matrix: Complex[][]): State {
    const size = this.amplitudes.length;

    if (matrix.length !== size || matrix.some((row) => row.length !== size)) {
      throw new Error("Matrix size must match state size");
    }

    const newAmplitudes: Complex[] = [];

    for (let i = 0; i < size; i++) {
      let sum = new Complex(0, 0);

      for (let j = 0; j < size; j++) {
        const u = matrix[i][j];
        const a = this.amplitudes[j];

        const product = Complex.product(u, a);
        sum = Complex.sum(sum, product);
      }

      newAmplitudes.push(sum);
    }

    this.amplitudes = newAmplitudes;

    return this;
  }

  evolve(step: number = 0.01) {
    const H = createHamiltonian(this.amplitudes.length);
    const U = getEvolutionMatrix(H, step);

    this.applyMatrix(U);
    this.normalize();
  }

  measure(): number[] {
    if (this.collapsed) {
      return this.indices;
    } else {
      const probabilities = this.getProbabilities();
      const source = [...probabilities];
      const result: number[] = [];
      this.amplitudes.forEach(() => {
        const total = source.reduce((sum, p) => sum + p, 0);
        const normalized = source.map((p) => p / total);
        const random = getRandom();
        let cumulative = 0;

        for (let i = 0; i < normalized.length; i++) {
          cumulative += normalized[i];
          if (random < cumulative) {
            result.push(i);
            source[i] = 0;
            return;
          }
        }
        result.push(source.length - 1);
        source[source.length - 1] = 0;
      });
      this.indices = result;
      this.collapsed = true;
      return result;
    }
  }
}
