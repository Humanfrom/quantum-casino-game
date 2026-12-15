import { icon, iconButton, logo } from "../icons";
import { POINTS, type Action } from "../../engine/game/round";

import { t, type Message } from "../../i18n";

export const operations: readonly Action[] = ["superpose", "collapse", "shiftPhase", "evolve"];

const copy = (key: Message) => `<span data-copy="${key}"></span>`;

// Translate the permanent controls in place so the canvas, tour and input
// listeners stay attached when the user switches languages in Settings.
export function localizeShell(root: HTMLElement) {
  for (const node of root.querySelectorAll<HTMLElement>("[data-copy]"))
    node.textContent = t(node.dataset.copy as Message);
  for (const node of root.querySelectorAll<HTMLElement>("[data-tip]")) {
    const value = t(node.dataset.tip as Message);
    node.title = value;
    if (node.hasAttribute("aria-label")) node.setAttribute("aria-label", value);
  }
  for (const node of root.querySelectorAll<HTMLElement>("[data-aria]"))
    node.setAttribute("aria-label", t(node.dataset.aria as Message));
}

export const cost = `<span class="cost">1 ${icon("bolt")}</span>`;

function readout(input: boolean) {
  return `<div class="readout ${input ? "input" : "target"}">
    <h2>${icon(input ? "bolt" : "target")}${copy(input ? "inputEnergy" : "targetRange")}</h2>
    <div><strong id="${input ? "input" : "range"}"></strong> ${copy("quanta")}</div>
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
  <div class="quick">${iconButton("sound", "sound")}${iconButton("help", "help")}</div>
  <header>
    <div class="brand">${iconButton("menu", "menu")}${logo}<span>QUANTUM <b>FUSION</b></span></div>
    <div class="counter">${copy("round")} <strong id="round"></strong><span class="elapsed" data-tip="timeHint">${icon("clock")}<time id="elapsed">00:00</time></span></div>
    <nav>
      ${iconButton("reset", "reset")}
      ${iconButton("sound", "sound")}
      <button class="help" data-command="help" data-aria="help">${icon("help")}${copy("help")}</button>
    </nav>
  </header>
  <main>
    <section class="welcome">
      <div class="wordmark">
        <div class="kicker">${logo} ${copy("kicker")}</div>
        <h1>QUANTUM <span>FUSION<i></i></span></h1>
      </div>
      <div class="choices">
        <button data-command="start">${icon("start")}<span id="start-label"></span>${icon("chevrons")}</button>
        <button data-command="levels">${icon("levels")}${copy("levels")}${icon("arrow")}</button>
        <button data-command="settings">${icon("settings")}${copy("settings")}${icon("arrow")}</button>
        <button data-command="exit">${icon("exit")}${copy("exit")}${icon("arrow")}</button>
        <div class="checkpoint" id="checkpoint"></div>
      </div>
    </section>
    <section class="briefing" id="briefing" aria-live="polite"></section>
    <section class="goodbye">
      ${logo}<h1>${copy("gameOver")}</h1><p id="exit-note"></p>
      <div class="buttons"><button class="primary" data-command="menu">${copy("backToMenu")}</button></div>
    </section>
    <section class="reactor" data-aria="reactor">
      <div class="orbit" aria-hidden="true">
        <svg viewBox="0 0 600 600" fill="none" stroke="currentColor">
          <circle cx="300" cy="300" r="292" stroke-opacity=".3"/>
          <circle cx="300" cy="300" r="286" stroke-width="5" stroke-dasharray="1 8.983" />
          <circle cx="300" cy="300" r="278" stroke-width="2" stroke-dasharray="86 34 17 300"/>
          <circle cx="300" cy="300" r="268" stroke-opacity=".45"/>
          <path d="M300 0v21M300 579v21M0 300h21M579 300h21"/>
        </svg>
      </div>
      <div class="machine" aria-hidden="true">
        <div class="casing"></div>
        <div class="core"><canvas></canvas></div>
        <div class="infall"></div>
      </div>
      <div class="star-id" id="star-id" data-aria="starId"></div>
      ${readout(true)}${readout(false)}
    </section>
    <section class="builder">
      <div class="heading">
        <h2>${icon("circuit")}${copy("circuit")}</h2>
        <div class="tools">
          ${copy("parentheses")}
          <button data-command="(" data-tip="openParen" aria-label="">(</button>
          <button data-command=")" data-tip="closeParen" aria-label="">)</button>
          <i></i>
          ${iconButton("undo", "undo")}
          ${iconButton("trash", "clear")}
        </div>
      </div>
      <div class="track"><div class="rail"><div class="chain scroll" id="chain"></div></div></div>
      <div id="formula" aria-live="polite"></div>
    </section>
    <section class="collection">
      <div class="heading">
        <h2>${icon("cards")}${copy("yourHand")} <span class="count" id="count"></span></h2>
        <span class="hint">${copy("moveHint")} <i>·</i> ${copy("selectHint")}</span>
      </div>
      <div class="tray">
        <div class="hand scroll" id="hand"></div>
        <div class="pack">
          <button class="deck" data-command="draw" data-tip="drawHint">
            <span class="stock" id="stock"></span>
            <svg class="blueprint" viewBox="0 0 100 140" aria-hidden="true">
              <g stroke="currentColor" stroke-width=".55" fill="none">
              ${Array.from({ length: 12 }, (_, i) => `<rect x="21" y="41" width="58" height="58" rx="8" transform="rotate(${i * 7.5} 50 70)"/>`).join("")}
              <circle cx="50" cy="70" r="24" fill="#0b1a35"/>
              </g>
            </svg>
            ${logo}
            <span class="draw">${copy("draw")} ${cost}</span>
          </button>
        </div>
      </div>
    </section>
    <aside>
      <section class="energy">
        <div class="heading"><h2>${icon("bolt")}${copy("points")}</h2><strong><span id="points"></span> / ${POINTS}</strong></div>
        <div class="segments">${"<i></i>".repeat(POINTS)}</div>
      </section>
      <section class="wave">
        <button class="heading" data-command="analysis" data-tip="analysisHint"><span>${icon("wave")}${copy("wave")}</span>${icon("expand")}</button>
        <button id="plot" data-command="analysis" data-aria="openAnalysis"></button>
      </section>
      <section class="actions">
        <div class="heading">
          <h2>${copy("operations")}</h2>
          <div class="picker"><span id="selected"></span>${icon("chevron")}<select id="selector" data-aria="selectCard"></select></div>
        </div>
        ${operations.map((action) => `<button data-command="${action}">${icon(action)}${copy(action)}${cost}</button>`).join("")}
      </section>
      <section class="ignition">
        <div class="dial">
          <button data-command="launch">${icon("power")}${copy("launch")}</button>
        </div>
      </section>
    </aside>
    <section class="report" id="report" hidden aria-live="polite"></section>
  </main>
  <div id="tour" hidden><div class="spot"></div><section class="tip" aria-live="polite"></section></div>
  <div id="notice" role="status" hidden></div>
  <dialog aria-labelledby="title"></dialog>`;
