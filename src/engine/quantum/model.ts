import type { ComplexValue, QuantumAction, QuantumSnapshot } from "./snapshot";

export const PHASE_ANGLE = Math.PI / 6;
export const EVOLUTION_STEP = 0.18;

/**
 * A simplified finite-dimensional quantum model, with ℏ = 1.
 * |s⟩ is the normalized uniform vector. H = I − |s⟩⟨s| is a Hermitian projector,
 * so its exponential is exact: U(t) = |s⟩⟨s| + exp(−it)(I − |s⟩⟨s|).
 * This mixes amplitudes without changing their total probability.
 */
export const MODEL_FORMULAS = {
  state: "|ψ⟩ = Σₖ αₖ|k⟩",
  born: "P(k) = |αₖ|² = Re(αₖ)² + Im(αₖ)²",
  normalization: "Σₖ |αₖ|² = 1",
  phase: "D(θ) = diag(exp(iθ), exp(2iθ), …, exp(niθ))",
  phaseUpdate: "α′ₖ = exp[i(k + 1)θ] αₖ",
  hamiltonian: "H = I − |s⟩⟨s|,  |s⟩ = (1/√n) Σₖ |k⟩",
  evolution: "U(t) = e⁻ⁱᴴᵗ = |s⟩⟨s| + e⁻ⁱᵗ (I − |s⟩⟨s|)",
  evolutionUpdate: "α′ₖ = ᾱ + e⁻ⁱᵗ(αₖ − ᾱ),  ᾱ = (1/n)Σⱼ αⱼ",
  correlation: "|k⟩ ↦ |cₖ, c₍ₖ₊₁₎ mod n, …, c₍ₖ₊ₙ₋₁₎ mod n⟩"
} as const;

export const snapshotFromAmplitudes = (amplitudes: readonly ComplexValue[], collapsed: boolean): QuantumSnapshot => ({
  amplitudes: amplitudes.map(({ re, im }) => ({ re, im })),
  probabilities: amplitudes.map(({ re, im }) => re * re + im * im),
  phases: amplitudes.map(({ re, im }) => (re === 0 && im === 0 ? 0 : Math.atan2(im, re))),
  collapsed
});

/** Pure operator evaluation is shared by preview and commit so they cannot diverge. */
export const transformAmplitudes = (
  amplitudes: readonly ComplexValue[],
  action: QuantumAction,
  parameter?: number
): ComplexValue[] => {
  const value = parameter ?? (action === "shiftPhase" ? PHASE_ANGLE : EVOLUTION_STEP);
  if (!Number.isFinite(value)) throw new Error("Параметр квантовой операции должен быть конечным числом.");

  if (action === "shiftPhase") {
    return amplitudes.map(({ re, im }, index) => {
      const angle = value * (index + 1);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return { re: re * cos - im * sin, im: re * sin + im * cos };
    });
  }

  const count = amplitudes.length;
  const mean = amplitudes.reduce(
    (sum, amplitude) => ({ re: sum.re + amplitude.re / count, im: sum.im + amplitude.im / count }),
    { re: 0, im: 0 }
  );
  const cos = Math.cos(value);
  const sin = -Math.sin(value);
  return amplitudes.map(({ re, im }) => {
    const deltaRe = re - mean.re;
    const deltaIm = im - mean.im;
    return { re: mean.re + deltaRe * cos - deltaIm * sin, im: mean.im + deltaRe * sin + deltaIm * cos };
  });
};

/** Card i sees the same state in a cyclically relabeled basis; no classical card is duplicated. */
export const rotateSnapshot = (snapshot: QuantumSnapshot, cardIndex: number): QuantumSnapshot => {
  const count = snapshot.amplitudes.length;
  const rotated = Array.from({ length: count }, (_, candidateIndex) => {
    const stateIndex = (((candidateIndex - cardIndex) % count) + count) % count;
    return snapshot.amplitudes[stateIndex];
  });
  return snapshotFromAmplitudes(rotated, snapshot.collapsed);
};
