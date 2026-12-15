import { getRandom } from "../../utils";
import { Complex } from "./complex";
import { EVOLUTION_STEP, PHASE_ANGLE, snapshotFromAmplitudes, transformAmplitudes } from "../quantum/model";
import type { ComplexValue, QuantumAction, QuantumSnapshot } from "../quantum/snapshot";

let nextStateId = 1;

/** A shared state of n correlated card assignments, independent of rendering and game rules. */
export class State {
  readonly id = `ψ-${nextStateId++}`;
  private amplitudes: Complex[];
  private indices: number[] = [];
  public collapsed = false;

  constructor(count: number, amplitudes?: readonly ComplexValue[]) {
    if (!Number.isInteger(count) || count < 1)
      throw new Error("Количество амплитуд должно быть положительным целым числом.");
    if (amplitudes && amplitudes.length !== count)
      throw new Error("Число амплитуд не совпадает с размерностью состояния.");
    this.amplitudes = amplitudes
      ? amplitudes.map(({ re, im }) => new Complex(re, im))
      : Array.from({ length: count }, () => {
          const magnitude = Math.sqrt(0.05 + getRandom());
          const phase = (getRandom() * 2 - 1) * Math.PI;
          return new Complex(magnitude * Math.cos(phase), magnitude * Math.sin(phase));
        });
    this.normalize();
  }

  normalize(): Complex[] {
    const norm = Math.sqrt(this.amplitudes.reduce((sum, amplitude) => sum + Complex.magnitudeSquared(amplitude), 0));
    if (!Number.isFinite(norm) || norm === 0) throw new Error("Невозможно нормировать нулевой или неконечный вектор.");
    // Reloading a unit vector must not introduce another round of floating-point drift.
    if (Math.abs(norm - 1) > 1e-14)
      this.amplitudes = this.amplitudes.map(({ re, im }) => new Complex(re / norm, im / norm));
    return this.amplitudes.map(({ re, im }) => new Complex(re, im));
  }

  snapshot(): QuantumSnapshot {
    return snapshotFromAmplitudes(this.amplitudes, this.collapsed);
  }

  getProbabilities(): number[] {
    return this.snapshot().probabilities;
  }

  preview(action: QuantumAction, parameter?: number): QuantumSnapshot {
    if (this.collapsed) return this.snapshot();
    return snapshotFromAmplitudes(transformAmplitudes(this.amplitudes, action, parameter), false);
  }

  shiftPhase(angle = PHASE_ANGLE): State {
    return this.applyOperation("shiftPhase", angle);
  }

  evolve(step = EVOLUTION_STEP): State {
    return this.applyOperation("evolve", step);
  }

  private applyOperation(action: QuantumAction, parameter: number): State {
    if (!this.collapsed)
      this.amplitudes = transformAmplitudes(this.amplitudes, action, parameter).map(
        ({ re, im }) => new Complex(re, im)
      );
    return this;
  }

  /** Generic matrix application remains available for experiments; dimensions and values are validated. */
  applyMatrix(matrix: Complex[][]): State {
    if (this.collapsed) return this;
    const size = this.amplitudes.length;
    if (matrix.length !== size || matrix.some((row) => row.length !== size))
      throw new Error("Matrix size must match state size");
    const amplitudes = matrix.map((row) =>
      row.reduce(
        (sum, value, index) => Complex.sum(sum, Complex.product(value, this.amplitudes[index])),
        new Complex(0, 0)
      )
    );
    if (amplitudes.some(({ re, im }) => !Number.isFinite(re) || !Number.isFinite(im)))
      throw new Error("Матрица содержит неконечные значения.");
    this.amplitudes = amplitudes;
    return this;
  }

  /** Sample one shared basis state, then assign a distinct candidate to every member of the group. */
  measure(): number[] {
    if (this.collapsed) return [...this.indices];
    const probabilities = this.getProbabilities();
    const total = probabilities.reduce((sum, probability) => sum + probability, 0);
    if (!(total > 0) || !Number.isFinite(total)) throw new Error("Невозможно измерить ненормируемое состояние.");
    const random = getRandom() * total;
    let cumulative = 0;
    let outcome = probabilities.reduce((last, probability, index) => (probability > 0 ? index : last), 0);
    for (let index = 0; index < probabilities.length; index++) {
      cumulative += probabilities[index];
      if (random < cumulative) {
        outcome = index;
        break;
      }
    }
    this.indices = probabilities.map((_, index) => (outcome + index) % probabilities.length);
    this.amplitudes = this.amplitudes.map((_, index) => new Complex(index === outcome ? 1 : 0, 0));
    this.collapsed = true;
    return [...this.indices];
  }
}
