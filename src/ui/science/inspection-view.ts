import type { QuantumCard } from "../../engine/game/quantum-card";
import type { QuantumAction, QuantumSnapshot } from "../../engine/quantum/snapshot";
import { cardLabel } from "../../engine/science/catalog";
import { html } from "../dom";
import {
  amplitudeLabel,
  normLabel,
  operationFormula,
  percent,
  phaseLabel,
  principlesMarkup,
  stateFormula
} from "./formulas";

export function snapshotBlock(snapshot: QuantumSnapshot, label: string): HTMLElement {
  const block = html(
    `<section class="snapshot-block"><div class="section-label"></div><code class="state-formula"></code><div class="norm-check"></div></section>`
  );
  block.querySelector(".section-label")!.textContent = label;
  block.querySelector("code")!.textContent = stateFormula(snapshot);
  block.querySelector(".norm-check")!.textContent =
    `∑ |αₖ|² = ${normLabel(snapshot)} · ${snapshot.collapsed ? "измерено" : "нормировано"}`;
  return block;
}

function phaseDiagram(snapshot: QuantumSnapshot, preview: QuantumSnapshot): SVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 160 160");
  svg.setAttribute("class", "phase-diagram");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    "Амплитуды совместных ветвей в порядке исходов карты: сплошные векторы сейчас, пунктирные после операции"
  );
  svg.innerHTML =
    '<circle cx="80" cy="80" r="60"/><path d="M10 80h140M80 10v140"/><text x="139" y="94">Re</text><text x="87" y="15">Im</text>';
  const draw = (state: QuantumSnapshot, ghost: boolean) =>
    state.amplitudes.forEach((value, index) => {
      const line = document.createElementNS(ns, "line");
      const x = 80 + value.re * 60,
        y = 80 - value.im * 60;
      for (const [key, number] of Object.entries({ x1: 80, y1: 80, x2: x, y2: y }))
        line.setAttribute(key, String(number));
      line.style.stroke = `var(--branch-${index % 5})`;
      if (ghost) {
        line.setAttribute("stroke-dasharray", "3 3");
        line.style.opacity = "0.65";
      }
      svg.append(line);
      if (!ghost) {
        const dot = document.createElementNS(ns, "circle");
        dot.setAttribute("cx", String(x));
        dot.setAttribute("cy", String(y));
        dot.setAttribute("r", "3");
        dot.style.fill = `var(--branch-${index % 5})`;
        svg.append(dot);
      }
    });
  draw(preview, true);
  draw(snapshot, false);
  return svg;
}

export function renderInspection(
  container: HTMLElement,
  card: QuantumCard,
  action: QuantumAction,
  canApply: boolean,
  apply: () => void
) {
  container.replaceChildren();
  const current = card.getSnapshot();
  const predicted = card.preview(action);
  const shared = card.state?.snapshot() ?? current;
  const sharedPreview = card.state?.preview(action) ?? predicted;
  const heading = html(
    `<div class="inspection-heading"><span class="state-badge"></span><code class="carrier-id"></code></div>`
  );
  heading.querySelector("span")!.textContent = card.isEntangled ? "Суперпозиция" : "Определённое состояние";
  heading.querySelector("code")!.textContent = `${card.id} · ${card.state?.id ?? "classical"}`;
  container.append(heading);
  if (card.isEntangled) container.append(snapshotBlock(shared, "ТЕКУЩЕЕ СОВМЕСТНОЕ СОСТОЯНИЕ"));
  const rows = html(
    '<div class="distribution"><div class="distribution-heading"><span>Исход</span><span>Сейчас → после</span></div></div>'
  );
  card.cards.forEach((candidate, index) => {
    const row = html(
      '<div class="distribution-row"><div class="distribution-values"><strong></strong><span></span></div><div class="probability-track"><i class="current-bar"></i><i class="preview-bar"></i></div><div class="amplitude-detail"></div></div>'
    );
    row.style.setProperty("--branch", `var(--branch-${index % 5})`);
    row.querySelector("strong")!.textContent = cardLabel(candidate);
    row.querySelector(".distribution-values span")!.textContent =
      `${percent(current.probabilities[index])} → ${percent(predicted.probabilities[index])}`;
    (row.querySelector(".current-bar") as HTMLElement).style.width = percent(current.probabilities[index]);
    (row.querySelector(".preview-bar") as HTMLElement).style.width = percent(predicted.probabilities[index]);
    const branchIndex = (index - card.index + current.amplitudes.length) % current.amplitudes.length;
    const amplitudeName = card.isEntangled ? `Ветвь g${branchIndex}: α` : "α";
    row.querySelector(".amplitude-detail")!.textContent =
      `${amplitudeName} = ${amplitudeLabel(current.amplitudes[index])} → ${amplitudeLabel(predicted.amplitudes[index])} · φ ${phaseLabel(current.phases[index], current.probabilities[index])} → ${phaseLabel(predicted.phases[index], predicted.probabilities[index])}`;
    rows.append(row);
  });
  container.append(rows);
  if (card.isEntangled) {
    const preview = html(
      '<section class="operation-preview"><div class="section-label">ПРЕДПРОСМОТР · ДЕЙСТВИЕ НЕ ПОТРАЧЕНО</div><code class="operator-formula"></code><p class="operation-explanation"></p></section>'
    );
    preview.querySelector("code")!.textContent = operationFormula(action);
    preview.querySelector("p")!.textContent =
      action === "shiftPhase"
        ? "Модули амплитуд сохраняются: проценты не меняются. Меняются относительные фазы — это влияет на интерференцию при следующей эволюции."
        : "Амплитуды смешиваются одним и тем же унитарным оператором. Предсказанные проценты совпадут с результатом применения операции.";
    preview.append(phaseDiagram(current, predicted), snapshotBlock(sharedPreview, "СОСТОЯНИЕ ПОСЛЕ ОПЕРАЦИИ"));
    const applyButton = html('<button class="apply-operation" type="button"></button>') as HTMLButtonElement;
    applyButton.textContent = `${action === "shiftPhase" ? "Применить сдвиг фаз" : "Применить эволюцию"} · 1 действие`;
    applyButton.disabled = !canApply;
    applyButton.addEventListener("click", apply);
    preview.append(applyButton);
    container.append(preview);
  } else {
    container.append(
      html(
        '<p class="panel-note">Вероятность исхода равна 1. Фазовые операции доступны только для неизмеренной группы.</p>'
      )
    );
  }
  container.append(html(principlesMarkup()));
}
