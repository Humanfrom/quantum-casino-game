import { renderHistory } from "./history-view";
import type { QuantumAction } from "../../engine/quantum/snapshot";
import { cardLabel, observedHand, observerId } from "../../engine/science/catalog";
import type { GameStore } from "../../stores/game";
import { element, html } from "../dom";
import { setScienceOpen } from "../components/science-visibility";
import { renderInspection } from "./inspection-view";

type Tab = "state" | "history";
type Callbacks = { select: (index: number) => void; apply: (action: QuantumAction) => void; openDeck: () => void };

export class SciencePanel {
  private state: GameStore | null = null;
  private busy = false;
  private tab: Tab = "state";
  private action: QuantumAction = "shiftPhase";
  private inspectedId = "";
  private selectedId = "";
  private lastOperation = "";
  private readonly abort = new AbortController();

  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: Callbacks
  ) {
    root.innerHTML = `<div class="science-heading"><div><span class="section-label">ИНСТРУМЕНТЫ НАБЛЮДАТЕЛЯ</span><h2>Исследование состояния</h2></div><button id="close-science" class="icon-button" aria-label="Свернуть исследование">×</button></div>
      <div class="science-tabs" role="tablist" aria-label="Научные инструменты">${(
        [
          ["state", "Состояние"],
          ["history", "Операции"]
        ] as const
      )
        .map(
          ([id, label]) =>
            `<button type="button" role="tab" id="tab-${id}" data-tab="${id}" aria-controls="science-content">${label}</button>`
        )
        .join("")}</div>
      <button class="science-deck-link" id="science-deck-open">Колода и известные связи ↗</button>
      <div class="science-controls"><label for="inspected-card">Карта из вашей руки</label><select id="inspected-card"></select><div class="operation-switch"><button data-operation="shiftPhase">Сдвиг фаз θ = π/6</button><button data-operation="evolve">Эволюция t = 0.18</button></div></div>
      <div id="science-content" class="science-content" role="tabpanel"></div>`;
    root.addEventListener(
      "click",
      (event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>("button");
        if (button?.dataset.tab) {
          this.tab = button.dataset.tab as Tab;
          this.render();
        }
        if (button?.dataset.operation) this.preview(button.dataset.operation as QuantumAction);
        if (button?.id === "science-deck-open") this.callbacks.openDeck();
        if (button?.id === "close-science") setScienceOpen(this.root.closest<HTMLElement>(".lab-shell")!, false);
      },
      { signal: this.abort.signal }
    );
    element<HTMLSelectElement>(root, "inspected-card").addEventListener(
      "change",
      (event) => {
        this.inspectedId = (event.target as HTMLSelectElement).value;
        this.render();
      },
      { signal: this.abort.signal }
    );
  }

  update(state: GameStore, busy: boolean) {
    this.state = state;
    this.busy = busy;
    const selected = state.players[observerId(state)].hand[state.selectedHandIndex ?? -1];
    if (state.activePlayerId === observerId(state) && selected && selected.id !== this.selectedId) {
      this.inspectedId = selected.id;
      this.selectedId = selected.id;
    } else if (state.selectedHandIndex === null) this.selectedId = "";
    const operation = state.quantumHistory[0];
    if (
      operation &&
      operation.id !== this.lastOperation &&
      operation.playerId === observerId(state) &&
      operation.action !== "measure"
    ) {
      this.inspectedId = operation.cardId;
      this.action = operation.action;
    }
    this.lastOperation = operation?.id ?? "";
    const hand = observedHand(state);
    if (!hand.some((card) => card.id === this.inspectedId))
      this.inspectedId = hand.find((card) => card.isEntangled)?.id ?? hand[0]?.id ?? "";
    const select = element<HTMLSelectElement>(this.root, "inspected-card");
    select.replaceChildren(
      ...hand.map((card, index) => {
        const option = document.createElement("option");
        option.value = card.id;
        option.textContent = `${index + 1}. ${card.isEntangled ? "Ψ · " + card.state?.id : cardLabel(card.cards[0])} · ${card.id}`;
        return option;
      })
    );
    select.value = this.inspectedId;
    this.render();
  }

  inspect(cardId: string) {
    if (!this.state || !observedHand(this.state).some((card) => card.id === cardId)) return;
    this.inspectedId = cardId;
    this.tab = "state";
    this.render();
  }

  preview(action: QuantumAction, focusGameSelection = false) {
    this.action = action;
    if (focusGameSelection && this.state && this.state.activePlayerId === observerId(this.state)) {
      const selected = observedHand(this.state)[this.state.selectedHandIndex ?? -1];
      if (selected) this.inspectedId = selected.id;
    }
    this.render();
  }

  private render() {
    if (!this.state) return;
    const state = this.state;
    element<HTMLSelectElement>(this.root, "inspected-card").value = this.inspectedId;
    for (const tab of this.root.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
      const active = tab.dataset.tab === this.tab;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    for (const button of this.root.querySelectorAll<HTMLButtonElement>("[data-operation]"))
      button.setAttribute("aria-pressed", String(button.dataset.operation === this.action));
    const content = element(this.root, "science-content");
    content.setAttribute("aria-labelledby", `tab-${this.tab}`);
    this.root.querySelector<HTMLElement>(".science-controls")!.hidden = this.tab === "history" || state.awaitingHandoff;
    content.replaceChildren();
    if (state.awaitingHandoff) {
      content.append(
        html(
          '<p class="empty-state">Передайте устройство. Данные следующего наблюдателя скрыты до подтверждения хода.</p>'
        )
      );
      return;
    }
    if (this.tab === "history") {
      renderHistory(content, state);
      return;
    }
    const hand = observedHand(state);
    const card = hand.find((card) => card.id === this.inspectedId);
    if (!card) {
      content.append(html('<p class="empty-state">В руке нет карт. Состояния вновь появятся после добора.</p>'));
      return;
    }
    const canApply =
      !this.busy &&
      state.phase === "playing" &&
      state.activePlayerId === observerId(state) &&
      state.actionsLeft > 0 &&
      !state.players[state.activePlayerId].isComputer &&
      card.isEntangled;
    renderInspection(content, card, this.action, canApply, () => {
      const index = hand.findIndex((candidate) => candidate.id === card.id);
      this.callbacks.select(index);
      this.callbacks.apply(this.action);
    });
  }

  dispose() {
    this.abort.abort();
  }
}
