import { STORY_LEVELS } from "../../engine/game/campaign";
import { finale } from "../../game/story";
import { levelView, roundCount } from "./campaign";
import { ACTION_VALUE, TIME_BUDGET, formatTime, type Score } from "../../engine/game/score";
import type { Progress } from "../../game/progress";
import { inventory } from "../science/inventory";
import type { QuantumAction } from "../../engine/quantum/snapshot";
import { formatNumber, formatRange } from "../../engine/game/expression";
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
<p>Положите √, x², |x|, log₂ или ! <b>после</b> числа или закрывающей скобки. Факториал перемножает целые числа от 1 до аргумента. Допустимы целые числа от 0 до 170.</p>
<code>5! = 120 &nbsp; · &nbsp; 0! = 1</code>
<p>Между числами карта − вычитает. В конце контура она меняет знак последнего числа или группы. Чтобы поменять знак всей суммы, сначала заключите её в скобки. После знака операции минус можно поставить перед аргументом.</p>
<code>10 [−] [+3] → 10 − 3 = 7<br>10 [−] → −10<br>10 [×] [−] [+3] → 10 × (−3) = −30</code>
<p>Если за числом сразу идёт отрицательная карта, её знак задаёт вычитание. Например, 10 [−2] [log₂] даёт 10 − log₂(2) = 9.</p></details>
<h3>Управляйте вероятностями</h3>
<p>Одних определённых карт в стартовой руке для победы не хватит. В раундах 1 и 2 у вас 4 золотые карты, с третьего раунда — 5. У каждой карты с символом ψ от 2 до 4 исходов со случайными начальными вероятностями. Выберите карту, чтобы сравнить шансы под графиком.</p>
<p>В начале раунда у вас 20 очков. Добор карты и каждая операция стоят одно очко. Выбор карты в меню «Операции» или правым кликом бесплатен.</p>
<p>Суперпозиция добавляет к выбранной карте от 1 до 3 разных вариантов той же категории из колоды. Интерференция меняет фазы, эволюция смешивает амплитуды. Схлопывание фиксирует один исход. Нажмите на график для анализа, прогноза и просмотра колоды.</p>
<p>Красная кнопка измерит все оставшиеся суперпозиции и активирует контур. Если после измерения выражение не определено, раунд проигран.</p>
<h3>Счёт за раунд</h3>
<p>За победу вы получите 1 очко за каждую оставшуюся секунду из первых ${TIME_BUDGET / 60} минут и ${ACTION_VALUE} очков за каждое оставшееся действие. Когда время бонуса истечёт, можно продолжать решать. В меню и на скрытой вкладке таймер останавливается.</p>
<details><summary>Клавиши</summary>
<p>1–9 — выложить карту, Shift + 1–7 — выбрать. D — добрать карту, Q — интерференция, E — эволюция. Скобки — ( и ), Backspace — убрать последний элемент. Ctrl + Enter — запуск. Esc — закрыть окно или вернуться в меню.</p></details>`;

export type DialogPage = "help" | "reset" | "analysis" | "history" | "inventory";

export type MenuPage = "levels" | "settings" | "exit";

export function menuDialog(page: MenuPage, progress: Progress) {
  const { sound, reduceMotion } = progress.data;
  const title = { levels: "Выбор уровня", settings: "Настройки", exit: "Выйти из игры?" }[page];
  let body: string;
  if (page === "levels") {
    body = levelView(progress.data);
  } else if (page === "settings") {
    body = `<div class="settings">
    <button data-command="sound" role="switch" aria-checked="${sound}">${icon("sound")}Звуки игры<i></i></button>
    <button data-command="motion" role="switch" aria-checked="${reduceMotion}">${icon("wave")}Уменьшить движение<i></i></button>
    </div><small>Настройки и прогресс ${progress.persistent ? "сохраняются в этом браузере." : "доступны только до перезагрузки страницы."}</small>`;
  } else {
    body = `<p>${progress.persistent ? "Прогресс сохранён в этом браузере." : "Хранилище браузера недоступно. После закрытия вкладки прогресс будет потерян."}</p>
      <div class="buttons"><button data-command="close">Отмена</button><button class="primary" data-command="quit">Выйти</button></div>`;
  }
  return dialogContent(title, body);
}

function dialogContent(title: string, body: string) {
  return `<div class="heading"><h2 id="title">${title}</h2>${iconButton("close", "Закрыть")}</div><div class="body">${body}</div>`;
}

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
  return dialogContent(title, tabs + body);
}

export function report(round: Round, score: Score) {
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
  const ending = success && round.number === STORY_LEVELS;
  return `<small>${success ? "Победа" : "Поражение"} · Раунд ${roundCount(round.number)}</small><h1>${ending ? "Проект «Маяк» завершён" : title}</h1>
    ${ending ? `<p class="finale">${finale}</p>` : `<p>${text} · Цель ${formatRange(round.deal.min, round.deal.max)} квантов</p>`}
    <div class="equation"><code>${result.formula} = <strong>${result.value === null ? "не определено" : formatNumber(result.value)}</strong></code>
    ${iconButton("history", "История операций")}</div>
    <div class="score">
      <div><span>${icon("clock")}Время · ${formatTime(TIME_BUDGET)}</span><b>${formatTime(score.seconds)}</b><em>+${score.timeBonus}</em></div>
      <div><span>${icon("bolt")}Действия</span><b>${round.points}${success ? " × " + ACTION_VALUE : " / 20"}</b><em>+${score.actionBonus}</em></div>
      <div><span>Итого</span><b>${score.total}</b></div>
    </div>
    ${ending ? "<p class='again'>Открыт свободный режим. Дальше можно играть без ограничения уровней.</p>" : success ? "" : "<p class='again'>Нажмите «Продолжить», чтобы повторить раунд.</p>"}
    <div class="buttons">
    <button class="primary" data-command="${success ? "next" : "retry"}">Продолжить${icon(success ? "arrow" : "reset")}</button>
    <button data-command="menu">${icon("menu")}В меню</button>
    <button data-command="exit">${icon("exit")}Выход</button>
    </div>`;
}
