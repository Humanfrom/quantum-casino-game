import type { QuantumSnapshot } from "../../engine/quantum/snapshot";
import type { Card } from "../../engine/game/expression";
import { label } from "../../engine/game/expression";

const number = (value: number, places = 3) => (Math.abs(value) < 0.0005 ? 0 : value).toFixed(places);
export const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
export const phaseLabel = (value: number, probability = 1) =>
  probability < 1e-12 ? "не определена" : `${((value * 180) / Math.PI).toFixed(1)}°`;
export const amplitudeLabel = ({ re, im }: { re: number; im: number }) =>
  `${number(re)} ${im < -0.0005 ? "−" : "+"} ${number(Math.abs(im))}i`;
export const stateFormula = (snapshot: QuantumSnapshot, faces: Card[]) =>
  `|ψ⟩ = ${snapshot.amplitudes.map((value, index) => `(${amplitudeLabel(value)})|${label(faces[index])}⟩`).join(" + ")}`;
export const normLabel = (snapshot: QuantumSnapshot) =>
  snapshot.probabilities.reduce((sum, value) => sum + value, 0).toFixed(6);
export const operationFormula = (action: "shiftPhase" | "evolve") =>
  action === "shiftPhase" ? "α′ₖ = exp[i(k + 1)θ] · αₖ, θ = π/6" : "|ψ′⟩ = U(0.18)|ψ⟩, U(t) = S + e⁻ⁱᵗ(I − S)";

export const principlesMarkup = `
  <details><summary>Математика модели</summary>
    <p>Карта представлена конечномерным состоянием. В суперпозиции от двух до четырёх амплитуд, по одной на каждый возможный исход. Карты независимы. Измерение выбирает один исход по правилу Борна.</p>
    <code>|ψ⟩ = ∑ αₖ|k⟩<br>αₖ = aₖ + ibₖ = rₖeⁱφₖ<br>P(k) = |αₖ|² = aₖ² + bₖ²<br>∑ |αₖ|² = 1</code>
    <p>Эволюция сохраняет норму. Здесь ℏ = 1, S = |s⟩⟨s|, |s⟩ = (1, …, 1)/√n, H = I − S.</p>
    <code>U(t) = e⁻ⁱᴴᵗ = S + e⁻ⁱᵗ(I − S)</code>
    <p>Осциллограмма на пульте иллюстрирует комплексные амплитуды с помощью отдельной гармоники для каждого исхода под гауссовой огибающей. Голубая линия показывает действительную часть сигнала, фиолетовая — мнимую. Вероятности указаны отдельно.</p>
    <a href="https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information" target="_blank" rel="noreferrer">О состояниях и правиле Борна ↗</a>
  </details>`;
