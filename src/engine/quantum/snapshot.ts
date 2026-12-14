/** Read-only values at a point in time; no live engine objects escape through a snapshot. */
export type ComplexValue = Readonly<{ re: number; im: number }>;

export type QuantumAction = "shiftPhase" | "evolve";

export type QuantumSnapshot = {
  amplitudes: ComplexValue[];
  probabilities: number[];
  phases: number[];
  collapsed: boolean;
};
