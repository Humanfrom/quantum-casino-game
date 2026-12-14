import { buildRemainingDeck, type RemainingDeckCard } from "../../engine/science/remaining-deck";
import type { GameStore } from "../../stores/game";
import { element } from "../dom";
import { icon } from "../icons";

export const deckDrawerMarkup = () => `
  <dialog id="deck-drawer" class="deck-drawer" aria-labelledby="deck-drawer-title">
    <header class="drawer-heading"><div><span class="section-label">ОБЗОР СОСТОЯНИЙ</span><h2 id="deck-drawer-title">Колода вне сброса</h2></div><button id="deck-drawer-close" class="icon-button" aria-label="Закрыть колоду">${icon("close")}</button></header>
    <div class="drawer-summary"><strong id="remaining-count">52</strong><span>карт остаётся в игре<br><small id="remaining-detail"></small></span></div>
    <p class="drawer-description">Здесь карты из резерва, рук и с поля. Сброшенные исключены. Видны только состояния и связи, доступные вам.</p>
    <div id="deck-group-filters" class="deck-group-filters" aria-label="Фильтр известных связей"></div>
    <div id="remaining-cards" class="remaining-cards" aria-label="Все карты вне сброса"></div>
  </dialog>`;

/** A read-only projection of the remaining carriers; the drawer never changes the game. */
export class DeckDrawer {
  private state: GameStore | null = null;
  private groupId: string | null = null;
  private gameId = -1;
  private readonly abort = new AbortController();
  constructor(
    private readonly dialog: HTMLDialogElement,
    private readonly inspect: (cardId: string) => void
  ) {
    element(dialog, "deck-drawer-close").addEventListener("click", () => dialog.close(), { signal: this.abort.signal });
    dialog.addEventListener(
      "click",
      (event) => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
      },
      { signal: this.abort.signal }
    );
  }
  open() {
    if (!this.state || this.state.awaitingHandoff) return;
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }
  update(state: GameStore) {
    this.state = state;
    if (this.gameId !== state.gameId) {
      this.gameId = state.gameId;
      this.groupId = null;
    }
    if (state.awaitingHandoff) {
      this.dialog.close();
      element(this.dialog, "remaining-cards").replaceChildren();
      element(this.dialog, "deck-group-filters").replaceChildren();
      return;
    }
    if (this.dialog.open) this.render();
  }
  private render() {
    if (!this.state) return;
    const data = buildRemainingDeck(this.state);
    if (this.groupId && !data.groups.some((group) => group.id === this.groupId)) this.groupId = null;
    element(this.dialog, "remaining-count").textContent = String(data.remainingCount);
    element(this.dialog, "remaining-detail").textContent =
      `В резерве: ${data.drawCount} · в сбросе: ${data.discardedCount}`;
    const filters = element(this.dialog, "deck-group-filters");
    filters.replaceChildren();
    const filter = (label: string, id: string | null) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.setAttribute("aria-pressed", String(this.groupId === id));
      button.addEventListener("click", () => {
        this.groupId = id;
        this.render();
      });
      filters.append(button);
    };
    filter("Все карты", null);
    for (const group of data.groups) filter(`${group.id} · ${group.memberIds.length} карт`, group.id);
    const cards = this.groupId ? data.cards.filter((card) => card.groupId === this.groupId) : data.cards;
    const list = element(this.dialog, "remaining-cards");
    list.replaceChildren(...cards.map((card, index) => this.cardTile(card, index)));
    if (!cards.length) {
      const empty = document.createElement("p");
      empty.textContent = "Все карты отправлены в сброс.";
      list.append(empty);
    }
  }
  private cardTile(card: RemainingDeckCard, index: number) {
    const tile = document.createElement("article");
    tile.className = `remaining-card status-${card.status}`;
    tile.dataset.carrier = card.id;
    const header = document.createElement("div");
    header.className = "remaining-card-header";
    const state = document.createElement("span");
    state.textContent = card.owned
      ? "В вашей руке"
      : card.measured
        ? "Измерена"
        : card.groupId
          ? "Известная связь"
          : "Не наблюдалась";
    const identity = document.createElement("code");
    identity.textContent = card.groupId ?? `#${String(index + 1).padStart(2, "0")}`;
    header.append(state, identity);
    const name = document.createElement("strong");
    name.className = "remaining-card-name";
    name.textContent = card.label;
    tile.append(header, name);
    for (const outcome of card.outcomes ?? []) {
      const row = document.createElement("div");
      row.className = "remaining-outcome";
      const label = document.createElement("span");
      label.textContent = outcome.label;
      const probability = document.createElement("span");
      probability.textContent = `${(outcome.probability * 100).toFixed(1)}%`;
      row.append(label, probability);
      tile.append(row);
    }
    if (card.groupId) {
      const link = document.createElement("div");
      link.className = "remaining-link";
      link.textContent = `⌁ ${card.groupId}`;
      tile.append(link);
    }
    if (card.owned) {
      const inspect = document.createElement("button");
      inspect.type = "button";
      inspect.className = "inspect-carrier";
      inspect.textContent = "Исследовать →";
      inspect.addEventListener("click", () => {
        this.dialog.close();
        this.inspect(card.id);
      });
      tile.append(inspect);
    }
    return tile;
  }
  dispose() {
    this.abort.abort();
    this.dialog.close();
  }
}
