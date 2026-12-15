import { binary, label, unary, type Card } from "../../engine/game/expression";
import type { QuantumCard } from "../../engine/game/quantum-card";
import { describe, type Round } from "../../engine/game/round";
import { tone } from "../components/cards";
import { percent } from "./formulas";

export function inventory(round: Round) {
  const list = (title: string, cards: QuantumCard[]) =>
    cards.length
      ? `
    <h3>${title} · ${cards.length}</h3>
    <div class="inventory">${cards
      .map(
        (card) =>
          `<button class="${tone(card)}" data-inspect="${card.id}" aria-label="Исследовать ${describe(card)}">${describe(card)}</button>`
      )
      .join("")}</div>`
      : "";
  const order: Card[] = [...Array.from({ length: 41 }, (_, i) => i - 20), ...binary, ...unary];
  const singles = new Map<Card, number>();
  const groups = new Map<string, number>();
  for (const card of round.deck) {
    if (Array.isArray(card)) {
      const name = card.map(label).join(" | ");
      groups.set(name, (groups.get(name) ?? 0) + 1);
    } else singles.set(card, (singles.get(card) ?? 0) + 1);
  }
  const slot = (name: string, count: number) =>
    `<div><b>${name}</b><small>${percent(count / round.deck.length)}</small></div>`;
  return `${list("Рука", round.hand)}
    ${list("Контур", round.cards.slice(round.hand.length))}
    <p>Выберите карту выше, чтобы посмотреть её состояние.</p>
    <h3>В колоде · ${round.deck.length}</h3>
    <p>Проценты здесь показывают шанс добора карты. У золотых карт от 2 до 4 исходов со случайными начальными вероятностями.</p>
    <div class="inventory">${order
      .filter((face) => singles.has(face))
      .map((face) => slot(label(face), singles.get(face)!))
      .join("")}</div>
    <div class="inventory quantum">${[...groups.keys()]
      .sort()
      .map((name) => slot(name, groups.get(name)!))
      .join("")}</div>`;
}
