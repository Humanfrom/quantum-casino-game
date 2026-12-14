import type { QuantumCard } from "../../engine/game/quantum-card";
import { label } from "../../engine/game/expression";
import { percent } from "./formulas";

export function plot(card: QuantumCard) {
  const { amplitudes, probabilities } = card.getSnapshot();
  const path = (imaginary: boolean) => {
    const points = [];
    for (let x = -150; x <= 150; x++) {
      const y = amplitudes.reduce((sum, { re, im }, i) => {
        const angle = x * (0.115 + 0.072 * i);
        const sin = Math.sin(angle),
          cos = Math.cos(angle);
        return sum + (imaginary ? re * sin + im * cos : re * cos - im * sin);
      }, 0);
      points.push(
        x + 150 + "," + (50 - (y * 42 * Math.exp((-x * x) / 7600)) / Math.sqrt(amplitudes.length)).toFixed(2)
      );
    }
    return `<polyline points="${points.join(" ")}" class="${imaginary ? "im" : "re"}"/>`;
  };
  return `<div class="scope"><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 50H300M150 0V100" fill="none" stroke="#496088" stroke-dasharray="3 4"/>
    ${path(true)}${path(false)}
    </svg></div>
    <div class="probabilities${card.cards.length > 2 ? " multiple" : ""}">${card.cards.map((face, i) => `<span>P(${label(face)}) <strong style="color:var(--branch-${i})">${Number(percent(probabilities[i]).slice(0, -1))}%</strong></span>`).join("")}
    ${card.isSuperposed ? "" : "<span>φ <strong>0°</strong></span>"}</div>`;
}
