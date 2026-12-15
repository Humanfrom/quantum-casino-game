import { t } from "../../i18n";
import type { QuantumSnapshot } from "../../engine/quantum/snapshot";
import type { Card } from "../../engine/game/expression";
import { label } from "../../engine/game/expression";

const number = (value: number, places = 3) => (Math.abs(value) < 0.0005 ? 0 : value).toFixed(places);
export const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
export const phaseLabel = (value: number, probability = 1) =>
  probability < 1e-12 ? t("phaseUndefined") : `${((value * 180) / Math.PI).toFixed(1)}°`;
export const amplitudeLabel = ({ re, im }: { re: number; im: number }) =>
  `${number(re)} ${im < -0.0005 ? "−" : "+"} ${number(Math.abs(im))}i`;
export const stateFormula = (snapshot: QuantumSnapshot, faces: Card[]) =>
  `|ψ⟩ = ${snapshot.amplitudes.map((value, index) => `(${amplitudeLabel(value)})|${label(faces[index])}⟩`).join(" + ")}`;
export const normLabel = (snapshot: QuantumSnapshot) =>
  snapshot.probabilities.reduce((sum, value) => sum + value, 0).toFixed(6);
export const operationFormula = (action: "shiftPhase" | "evolve") =>
  action === "shiftPhase" ? "α′ₖ = exp[i(k + 1)θ] · αₖ, θ = π/6" : "|ψ′⟩ = U(0.18)|ψ⟩, U(t) = S + e⁻ⁱᵗ(I − S)";

export const principlesMarkup = () => `
  <details><summary>${t("mathModel")}</summary>
    <p>${t("modelDetails")}</p>
    <code>|ψ⟩ = ∑ αₖ|k⟩<br>αₖ = aₖ + ibₖ = rₖeⁱφₖ<br>P(k) = |αₖ|² = aₖ² + bₖ²<br>∑ |αₖ|² = 1</code>
    <p>${t("evolutionNorm")} ℏ = 1, S = |s⟩⟨s|, |s⟩ = (1, …, 1)/√n, H = I − S.</p>
    <code>U(t) = e⁻ⁱᴴᵗ = S + e⁻ⁱᵗ(I − S)</code>
    <p>${t("plotDetails")}</p>
    <a href="https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information" target="_blank" rel="noreferrer">${t("bornLink")} ↗</a>
  </details>`;
