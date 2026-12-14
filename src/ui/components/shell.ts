import { icon } from "../icons";
import { deckDrawerMarkup } from "../deck/DeckDrawer";
import { dialogsMarkup } from "./dialogs";

export const shellMarkup = () => `
<main class="lab-shell">
  <header class="topbar">
    <a class="brand" href="./" aria-label="Quantum — лаборатория вероятностей">${icon("orbit")}<span>QUANTUM<small>ЛАБОРАТОРИЯ ВЕРОЯТНОСТЕЙ</small></span></a>
    <div class="experiment-id"><span class="live-dot"></span> ИНТЕРАКТИВНЫЙ ЭКСПЕРИМЕНТ <code>ψ / 01</code></div>
    <div class="header-controls">
      <label class="mode-select"><span class="sr-only">Второй игрок в новой партии</span><select id="game-mode"><option value="computer">С компьютером</option><option value="human">Два наблюдателя</option></select></label>
      <button class="icon-button" data-action="newGame" aria-label="Новая партия" title="Новый эксперимент">${icon("reset")}</button>
      <button class="icon-button" data-dialog="rules-dialog" aria-label="Как играть" title="Как играть">${icon("help")}</button>
      <button id="science-toggle" class="science-toggle" aria-controls="science-panel" aria-expanded="true">${icon("wave")}<span>Исследование</span></button>
    </div>
  </header>
  <section class="workspace" aria-label="Игровое поле">
    <div class="workspace-bar"><div><span class="section-label">ПОЛЕ ЭКСПЕРИМЕНТА</span><h1 id="turn-label">Ваш ход</h1></div><div class="view-controls" role="group" aria-label="Масштаб камеры"><button data-view="close" aria-pressed="false">Близко</button><button data-view="medium" aria-pressed="true">Средне</button><button data-view="full" aria-pressed="false">Весь стол</button></div><code id="round-label">ХОД 01</code></div>
    <section class="scoreboard" aria-label="Результаты наблюдателей">
      ${[0, 1].map((id) => `<article class="player-panel" id="player-${id}"><div class="player-main"><span class="player-number">0${id + 1}</span><h2 id="name-${id}"></h2><span id="turn-${id}" class="player-turn"></span><strong id="score-${id}">00</strong><small>очк.</small></div><div class="player-detail"><span id="combination-${id}">Пустое поле</span><span id="hand-count-${id}"></span></div><div class="score-track"><span id="progress-${id}"></span></div></article>`).join("")}
    </section>
    <div class="scene-stage" id="scene-stage"><div class="scene-targets" id="scene-targets" aria-label="Карты и поля игрового эксперимента"></div></div>
    <button id="deck-open" class="deck-open" data-open-deck aria-label="Открыть колоду">${icon("cards")} Колода <span id="remaining-badge">52</span></button>
    <div class="scene-legend"><span><i class="cyan-dot"></i> ваше поле</span><span><i class="violet-dot"></i> связанное состояние</span><code>P = |α|²</code></div>
    <div class="turn-toast" id="turn-toast" aria-hidden="true"></div>
    <div id="attack-options" class="attack-options" aria-label="Доступные комбинации для атаки"></div>
    <div id="interaction-hint" class="interaction-hint" role="status"></div>
    <nav class="action-dock" aria-label="Игровые действия">
      <button data-action="phase" id="phase-button" class="ability-button">${icon("orbit")}<span>Сдвиг фаз<small>θ = π/6</small></span><kbd>Q</kbd></button>
      <button data-action="evolve" id="evolve-button" class="ability-button">${icon("wave")}<span>Эволюция<small>U(t), t = 0.18</small></span><kbd>E</kbd></button>
      <button data-action="discard" id="discard-button" class="discard-button" aria-label="Сбросить выделенные карты" title="Сбросить выделенные карты">${icon("trash")}<span id="discard-selection-count"></span></button>
      <button data-action="clearSelection" id="clear-selection" class="clear-selection" aria-label="Снять выделение" title="Снять выделение">×</button>
      <button data-action="attack" id="attack-button" class="attack-button"><strong>Атака</strong><small id="attack-points">Выберите комбинацию</small></button>
      <button data-action="endTurn" id="end-turn-button" class="end-turn-button"><span><strong id="end-turn-text">Завершить ход</strong><small id="actions-label">2 действия</small></span>${icon("arrow")}</button>
    </nav>
    <footer class="bottom-bar"><div class="deck-stats"><span>Резерв <strong id="deck-count">42</strong></span><span>Архив <strong id="discard-count">0</strong></span></div><div class="keyboard-hint">1–5 карта · Shift+1–5 поле · A атака · Del сброс</div><div class="utility-buttons"><button class="icon-button" data-dialog="history-dialog" aria-label="Журнал ходов">${icon("history")}</button><button class="icon-button" id="effects-button" data-action="effects" aria-label="Эффекты" aria-pressed="true">${icon("sparkle")}</button><button class="icon-button" id="sound-button" data-action="sound" aria-label="Звук" aria-pressed="false">${icon("muted")}</button></div></footer>
  </section>
  <aside id="science-panel" class="science-panel" aria-label="Научная панель"></aside>
  ${deckDrawerMarkup()}
  ${dialogsMarkup()}
</main>`;
