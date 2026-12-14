import { inventory } from "../science/inventory";
import type { QuantumAction } from "../../engine/quantum/snapshot";
import { formatNumber } from "../../engine/game/expression";
import type { Round } from "../../engine/game/round";
import { historyView, inspection } from "../science/inspection-view";
import { icon, iconButton } from "../icons";

const help = `<p>Восстановите термоядерный синтез. Измените входную энергию так, чтобы результат попал в зелёный диапазон, включая границы. При недоборе звезда погаснет, при перегрузке станет чёрной дырой.</p>
<h3>Соберите контур</h3>
<p>Нажмите на карту, чтобы выложить её. Нажмите ещё раз, чтобы вернуть в руку. Числа прибавляются со своим знаком. Карта операции между числами заменяет сложение.</p>
<code>10 &nbsp; [+6] [×] [−3] &nbsp; → &nbsp; 10 + 6 × (−3) = −8</code>
<p>Первая открывающая скобка обхватывает вход. Скобка сразу после числа означает умножение. Скобки, возврат карт и запуск бесплатны.</p>
<details><summary>Все математические операции</summary>
<p>Сначала вычисляются скобки, затем функции, степени (^), умножение и деление, в конце сложение и вычитание. Степени вычисляются справа налево.</p>
<p>Положите √, x², |x| или log₂ <b>после</b> числа или закрывающей скобки, чтобы взять корень, квадрат, модуль или двоичный логарифм. Для отрицательного аргумента после другого числа используйте явный плюс перед картой.</p>
<code>10 &nbsp; [−2] [log₂] &nbsp; → &nbsp; 10 − log₂(2) = 9</code></details>
<h3>Управляйте вероятностями</h3>
<p>В стартовой руке 5 из 7 карт уже в суперпозиции. На каждой золотой карте с символом ψ случайно выпадает от 2 до 4 вариантов. Вначале они равновероятны.</p>
<p>В начале раунда у вас 20 очков. Добор карты и каждая операция стоят одно очко. Выбор карты в меню «Операции» или правым кликом бесплатен.</p>
<p>Суперпозиция добавляет к выбранной карте от 1 до 3 разных вариантов той же категории из колоды. Интерференция меняет фазы, эволюция смешивает амплитуды. Схлопывание фиксирует один исход. Нажмите на график для анализа, прогноза и просмотра колоды.</p>
<p>Красная кнопка измерит все оставшиеся суперпозиции и активирует контур. Если после измерения выражение не определено, раунд проигран.</p>
<details><summary>Клавиши</summary>
<p>1–9 — выложить карту, Shift + 1–7 — выбрать. D — добрать карту, Q — интерференция, E — эволюция. Скобки — ( и ), Backspace — убрать последний элемент. Ctrl + Enter — запуск. Esc — закрыть окно.</p></details>`;

export type DialogPage = "help" | "reset" | "analysis" | "history" | "inventory";

export function dialogView(page: DialogPage, round: Round, action: QuantumAction) {
  const analysis = page === "analysis" || page === "history" || page === "inventory";
  const title = analysis ? "Волновая функция" : page === "help" ? "Как играть" : "Начать раунд заново?";
  const tabs = analysis
    ? `<div class="tabs">
    <button data-command="analysis" aria-pressed="${page === "analysis"}">${icon("wave")}Состояние</button>
    <button data-command="history" aria-pressed="${page === "history"}">${icon("history")}История · ${round.history.length}</button><button data-command="inventory" aria-pressed="${page === "inventory"}">${icon("cards")}Колода</button></div>`
    : "";
  const body =
    page === "inventory"
      ? inventory(round)
      : page === "analysis"
        ? inspection(round, action)
        : page === "history"
          ? historyView(round)
          : page === "help"
            ? help
            : `<p>Вы получите исходную руку и 20 очков. Текущий контур и история операций будут сброшены.</p>
      <div class="buttons"><button data-command="close">Отмена</button><button class="primary" data-command="retry">Начать заново</button></div>`;
  return `<div class="heading"><h2 id="title">${title}</h2>${iconButton("close", "Закрыть")}</div><div class="body">${tabs}${body}</div>`;
}

export function report(round: Round) {
  const result = round.result!;
  const title = {
    stable: "Синтез стабилизирован",
    low: "Звезда погасла",
    high: "Чёрная дыра",
    invalid: "Синтез прерван"
  }[result.outcome];
  const text = {
    stable: "Установка восстановлена",
    low: "Недостаточно энергии",
    high: "Перегрузка реактора",
    invalid: result.error
  }[result.outcome];
  const success = result.outcome === "stable";
  return `<small>${success ? "Победа" : "Поражение"} · Раунд ${round.number}</small><h1>${title}</h1>
    <p>${text} · Цель ${round.deal.min}–${round.deal.max} квантов</p>
    <code>${result.formula} = <strong>${result.value === null ? "не определено" : formatNumber(result.value)}</strong></code>
    <div class="buttons">
    <button data-command="history">${icon("history")}История</button>
    <button class="primary" data-command="${success ? "next" : "retry"}">${success ? "Следующий раунд" : "Повторить"}${icon(success ? "arrow" : "reset")}</button>
    </div>`;
}
