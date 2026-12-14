import { icon, iconButton, logo } from "../icons";
import { POINTS, type Action } from "../../engine/game/round";

export const operations: Record<Action, string> = {
  superpose: "Суперпозиция",
  collapse: "Схлопнуть",
  shiftPhase: "Интерференция",
  evolve: "Эволюция"
};
export const cost = `<span class="cost">1 ${icon("bolt")}</span>`;

function readout(input: boolean) {
  return `<div class="readout ${input ? "input" : "target"}">
    <h2>${icon(input ? "bolt" : "target")}${input ? "Входная энергия" : "Целевой диапазон"}</h2>
    <div><strong id="${input ? "input" : "range"}"></strong> <span>квантов</span></div>
    <svg viewBox="0 0 260 42" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 5H178L212 36H257" opacity=".55" fill="none" stroke="currentColor"/>
      <circle cx="256" cy="36" r="3" fill="currentColor"/>
      <path d="M0 5H36" stroke="currentColor" stroke-width="3"/>
      ${Array.from({ length: 12 }, (_, i) => `<path d="M${4 + 6 * i} 14l-3 6" opacity=".55" stroke="currentColor" stroke-width="2"/>`).join("")}
    </svg>
  </div>`;
}

export const shell = `
  <div class="cosmos" aria-hidden="true"><div class="dust"></div></div>
  <header>
    <div class="brand">${logo}<span>QUANTUM <b>FUSION</b></span></div>
    <div class="counter">Раунд <strong id="round"></strong></div>
    <nav>
      ${iconButton("reset", "Начать раунд заново")}
      ${iconButton("sound", "Звук")}
      <button class="help" data-command="help" aria-label="Как играть">${icon("help")}<span>Как играть</span></button>
    </nav>
  </header>
  <main>
    <section class="reactor" aria-label="Реактор термоядерного синтеза">
      <div class="machine" aria-hidden="true">
        <div class="casing"></div>
        <div class="core"><canvas></canvas></div>
        <div class="infall"></div>
      </div>
      ${readout(true)}${readout(false)}
    </section>
    <section class="builder">
      <div class="heading">
        <h2>${icon("circuit")}Контур синтеза</h2>
        <div class="tools">
          <span>Скобки</span>
          <button data-command="(" aria-label="Открыть скобку" title="Открыть скобку">(</button>
          <button data-command=")" aria-label="Закрыть скобку" title="Закрыть скобку">)</button>
          <i></i>
          ${iconButton("undo", "Убрать последний элемент")}
          ${iconButton("trash", "Вернуть все карты в руку")}
        </div>
      </div>
      <div class="track"><div class="rail"><div class="chain scroll" id="chain"></div></div></div>
      <div id="formula" aria-live="polite"></div>
    </section>
    <section class="collection">
      <div class="heading">
        <h2>${icon("cards")}Ваша рука <span class="count" id="count"></span></h2>
        <span class="hint">Клик — переместить <i>·</i> Правый клик — выбрать</span>
      </div>
      <div class="tray">
        <div class="hand scroll" id="hand"></div>
        <div class="pack">
          <button class="deck" data-command="draw" title="Взять карту из колоды за 1 очко">
            <span class="stock" id="stock"></span>
            <svg class="blueprint" viewBox="0 0 100 140" aria-hidden="true">
              <g stroke="currentColor" stroke-width=".55" fill="none">
              ${Array.from({ length: 12 }, (_, i) => `<rect x="21" y="41" width="58" height="58" rx="8" transform="rotate(${i * 7.5} 50 70)"/>`).join("")}
              <circle cx="50" cy="70" r="24" fill="#0b1a35"/>
              </g>
            </svg>
            ${logo}
            <span class="draw">Взять ${cost}</span>
          </button>
        </div>
      </div>
    </section>
    <aside>
      <section class="energy">
        <div class="heading"><h2>${icon("bolt")}Очки действий</h2><strong><span id="points"></span> / ${POINTS}</strong></div>
        <div class="segments">${"<i></i>".repeat(POINTS)}</div>
      </section>
      <section class="wave">
        <button class="heading" data-command="analysis" title="Подробный анализ и история"><span>${icon("wave")}Волновая функция</span>${icon("expand")}</button>
        <button id="plot" data-command="analysis" aria-label="Открыть анализ волновой функции"></button>
      </section>
      <section class="actions">
        <div class="heading">
          <h2>Операции</h2>
          <div class="picker"><span id="selected"></span>${icon("chevron")}<select id="selector" aria-label="Выбрать карту для операций"></select></div>
        </div>
        ${(Object.keys(operations) as Action[]).map((action) => `<button data-command="${action}">${icon(action)}${operations[action]}${cost}</button>`).join("")}
      </section>
      <section class="ignition">
        <div class="dial">
          <button data-command="launch">${icon("power")}Запуск</button>
        </div>
      </section>
    </aside>
    <section class="report" id="report" hidden aria-live="polite"></section>
  </main>
  <div id="notice" role="status" hidden></div>
  <dialog aria-labelledby="title"></dialog>`;
