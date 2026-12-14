import type { QuantumSnapshot } from "../../engine/quantum/snapshot";

const number = (value: number, places = 3) => (Math.abs(value) < 0.0005 ? 0 : value).toFixed(places);
export const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
export const phaseLabel = (value: number, probability = 1) =>
  probability < 1e-12 ? "не определена" : `${((value * 180) / Math.PI).toFixed(1)}°`;
export const amplitudeLabel = ({ re, im }: { re: number; im: number }) =>
  `${number(re)} ${im < -0.0005 ? "−" : "+"} ${number(Math.abs(im))}i`;
export const stateFormula = (snapshot: QuantumSnapshot) =>
  `|ψᴳ⟩ = ${snapshot.amplitudes.map((value, index) => `(${amplitudeLabel(value)})|g${index}⟩`).join(" + ")}`;
export const normLabel = (snapshot: QuantumSnapshot) =>
  snapshot.probabilities.reduce((sum, value) => sum + value, 0).toFixed(6);
export const operationLabel = (action: string) =>
  action === "shiftPhase" ? "Сдвиг фаз" : action === "evolve" ? "Эволюция" : "Измерение";

export const operationFormula = (action: "shiftPhase" | "evolve") =>
  action === "shiftPhase"
    ? "α′ₖ = exp[i(k + 1)θ] · αₖ, θ = π/6     →     P′(gₖ) = P(gₖ)"
    : "|ψ′⟩ = U(0.18)|ψ⟩,    U(t) = S + e⁻ⁱᵗ(I − S)";

export const principlesMarkup = () => `
  <details class="theory-note"><summary>Математика модели</summary>
    <p>Конечномерная учебная модель: одна группа описывается совместным состоянием, а не независимыми случайными картами.</p>
    <p>Амплитуды и фазы относятся к совместным ветвям группы. Проценты у выбранной карты — её собственное распределение исходов, полученное из этого общего состояния.</p>
    <div class="equation">|ψᴳ⟩ = ∑ αₖ|gₖ⟩</div>
    <div class="equation">αₖ = aₖ + ibₖ = rₖeⁱφₖ</div>
    <div class="equation">P(gₖ) = |αₖ|² = aₖ² + bₖ²</div>
    <div class="equation">∑ |αₖ|² = 1</div>
    <p>Эволюция сохраняет норму. Здесь ℏ = 1; S = |s⟩⟨s|, |s⟩ = (1, …, 1)/√n, H = I − S.</p>
    <div class="equation">U(t) = e⁻ⁱᴴᵗ = S + e⁻ⁱᵗ(I − S)</div>
    <p>В ветви gₖ носитель i получает карту C₍ₖ₊ᵢ₎ mod n. Так карты группы остаются различными после измерения. Один результат выбирается по правилу Борна и фиксируется для всей группы.</p>
    <a href="https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information" target="_blank" rel="noreferrer">О состояниях и правиле Борна ↗</a>
  </details>`;
