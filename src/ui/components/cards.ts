import { t } from "../../i18n";
import type { QuantumCard } from "../../engine/game/quantum-card";
import type { Round } from "../../engine/game/round";
import { describe } from "../../engine/game/round";
import { formatNumber, label } from "../../engine/game/expression";
import { icon } from "../icons";

const waves = (
  flip: boolean
) => `<svg class="filaments" viewBox="0 0 110 54" preserveAspectRatio="none" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width=".8" transform="${flip ? "translate(110 0) scale(-1 1)" : ""}">
  ${Array.from({ length: 16 }, (_, i) => `<path d="M-5 ${16 + i * 2} C36 ${2 + i * 3} 59 ${58 - i * 2.7} 115 ${12 + i * 2.4}" opacity="${0.86 - i * 0.045}"/>`).join("")}
  </g></svg>`;
const lines = [waves(false), waves(true)];

export const tone = (card: QuantumCard) =>
  card.isSuperposed
    ? "quantum"
    : typeof card.cards[0] === "number"
      ? card.cards[0] < 0
        ? "negative"
        : "positive"
      : "operation";

export function cardButton(card: QuantumCard, selected: boolean, inChain: boolean) {
  const color = tone(card);
  const name = describe(card);
  const destination = inChain ? t("returnCard") : t("placeCard");
  const sign = card.isSuperposed ? "ψ" : typeof card.cards[0] === "number" ? "◇" : "ƒ";
  return `<button class="card ${color}${selected ? " selected" : ""}" data-card="${card.id}" aria-pressed="${selected}" aria-label="${destination} · ${name}" title="${destination} · ${name}">
    <span class="face">${card.cards.map((face) => `<b class="${label(face).length > 2 ? "long" : ""}">${label(face)}</b>`).join("")}</span>
    <span class="corner">${sign}</span>
    ${lines[Number(color === "negative" || color === "operation")]}
    </button>`;
}

export function chainView(round: Round) {
  const calculation = round.preview();
  const value = calculation.value;
  const tiles = round.circuit.map((item, index) => {
    if (typeof item === "number") return `<span class="source">${icon("bolt")}${item}</span>`;
    if (typeof item === "string")
      return `<button class="bracket" aria-label="${t("removeParen")}" data-remove="${index > round.inputIndex ? index - 1 : index}">${item}</button>`;
    return cardButton(item, round.selected === item, true);
  });
  const empty = !round.chain.length;
  const slot = empty ? `<span class="placeholder">${icon("plus")}${t("placeHint")}</span>` : "";
  const output = empty || value === null ? "?" : formatNumber(value);
  const chain = `${tiles.join("")}${slot}${icon("chevrons")}<span class="output${output.length > 4 ? " small" : ""}">${output}</span>`;
  const issue = calculation.error ?? calculation.warning;
  const hint = issue ? `<span>${issue}</span>` : round.uncertain ? `<span>${t("measureHint")}</span>` : "";
  return { chain, formula: empty ? "" : `<code>${calculation.formula} = ${output}</code>${hint}` };
}
