import { t } from "../../i18n";
import { label, type Card } from "../../engine/game/expression";
import { describe, type Round } from "../../engine/game/round";
import type { QuantumAction, QuantumSnapshot } from "../../engine/quantum/snapshot";
import {
  amplitudeLabel,
  normLabel,
  operationFormula,
  percent,
  phaseLabel,
  principlesMarkup,
  stateFormula
} from "./formulas";

const snapshotBlock = (heading: string, snapshot: QuantumSnapshot, faces: Card[]) =>
  `<div class="snapshot"><small>${heading}</small><code>${stateFormula(snapshot, faces)}</code>
  <small>∑ |αₖ|² = ${normLabel(snapshot)}</small></div>`;

function phaseDiagram(snapshot: QuantumSnapshot, preview: QuantumSnapshot) {
  const vectors = (state: QuantumSnapshot, ghost: boolean) =>
    state.amplitudes
      .map((value, index) => {
        const x = 80 + value.re * 60,
          y = 80 - value.im * 60;
        return `<g stroke="var(--branch-${index})" stroke-width="2"><line x1="80" y1="80" x2="${x}" y2="${y}" ${ghost ? 'stroke-dasharray="3 3" opacity=".65"' : ""}/>
      ${ghost ? "" : `<circle cx="${x}" cy="${y}" r="2" fill="var(--branch-${index})"/>`}</g>`;
      })
      .join("");
  return `<svg viewBox="0 0 160 160" class="phase" role="img" aria-label="${t("complexPlane")}">
    <g stroke="#445574" fill="none"><circle cx="80" cy="80" r="60"/><path d="M10 80h140M80 10v140"/></g>
    <text x="139" y="94">Re</text><text x="87" y="15">Im</text>
    ${vectors(preview, true)}${vectors(snapshot, false)}</svg>`;
}

export function inspection(round: Round, action: QuantumAction) {
  const card = round.selected;
  const now = card.getSnapshot(),
    next = card.preview(action);
  const quantum = card.isSuperposed;
  const branch = (i: number, state: QuantumSnapshot) =>
    `<div>α = ${amplitudeLabel(state.amplitudes[i])} · φ = ${phaseLabel(state.phases[i], state.probabilities[i])}</div>`;
  const issue = round.restriction(action);
  return `${snapshotBlock(t("cardState") + " " + describe(card), now, card.cards)}
    ${
      quantum
        ? `<div class="tabs">
      ${(["shiftPhase", "evolve"] as const).map((op) => `<button data-preview="${op}" aria-pressed="${op === action}">${t(op)}</button>`).join("")}
    </div>
    <code>${operationFormula(action)}</code>
    <p>${action === "shiftPhase" ? t("phaseHint") : t("evolveHint")}</p>`
        : `<p>${t("certainHint")}</p>`
    }
    <div class="distribution">${phaseDiagram(now, next)}<div>
    ${card.cards
      .map(
        (face, i) => `<div class="branch" style="--color:var(--branch-${i})">
      <b>P(${label(face)}) = ${percent(now.probabilities[i])}${quantum ? " → " + percent(next.probabilities[i]) : ""}</b>
      <div class="bar"><i style="width:${percent(now.probabilities[i])}"></i></div>
      ${branch(i, now)}${quantum ? branch(i, next) : ""}
      </div>`
      )
      .join("")}</div></div>
    ${
      quantum
        ? `<small>${t("previewHint")}</small>
    ${snapshotBlock(t("after"), next, card.cards)}
    <button class="primary" data-command="${action}" ${issue ? "disabled" : ""}>${issue || t("apply")}</button>`
        : ""
    }
    ${principlesMarkup()}`;
}

export function historyView(round: Round) {
  return round.history.length
    ? round.history
        .map(
          (record, i) => `
    <details ${i === 0 ? "open" : ""}><summary>${t(record.action)} · ${record.from.map(label).join(" | ")}${record.atLaunch ? ` · ${t("atLaunch")}` : ""}</summary>
    ${snapshotBlock(t("before"), record.before, record.from)}
    ${snapshotBlock(t("after"), record.after, record.to)}
    </details>`
        )
        .join("")
    : `<p>${t("emptyHistory")}</p>`;
}
