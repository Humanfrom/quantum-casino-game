import { missions, starFor, STORY_LEVELS } from "../../engine/game/campaign";
import { formatRange } from "../../engine/game/expression";
import type { Progress } from "../../game/progress";
import { briefings } from "../../game/story";
import { icon } from "../icons";

const roundNumber = (n: number) => String(n).padStart(2, "0");
export const roundCount = (n: number) => roundNumber(n) + " / " + (n > STORY_LEVELS ? "∞" : STORY_LEVELS);

function journey(completed: number) {
  return `<span class="journey" aria-hidden="true">${Array.from({ length: STORY_LEVELS }, (_, index) => `<i class="${index < completed ? "lit" : ""}"></i>`).join("")}</span>`;
}

export function briefingView(n: number) {
  const { title, message, source } = briefings[n];
  const mission = missions[n];
  return `<div class="transmission">
    ${icon("wave")}<span>${source ?? "Станция «Заря»"}</span><i></i><b>${n === 0 ? "Пролог" : roundCount(n)}</b>
    </div>
    <h1>${title}</h1>
    <div class="message">${message.map((line) => `<p>${line}</p>`).join("")}</div>
    ${
      mission
        ? `<div class="mission-energy">
      <div>Вход<b>${mission.input}</b></div>${icon("arrow")}
      <div>Цель в квантах<b>${formatRange(mission.min, mission.max)}</b></div>
    </div>`
        : ""
    }
    ${n === 0 ? "" : journey(n - 1)}
    <div class="buttons">
      <button class="primary" data-command="begin">${n === 0 ? "Начать обучение" : "Начать раунд"}${icon("arrow")}</button>
      <button data-command="menu">В меню</button>
    </div>`;
}

export function levelView({ levels, current }: Progress["data"]) {
  const completed = levels.slice(1, STORY_LEVELS + 1).filter((level) => level.best !== undefined).length;
  const tile = (n: number) => {
    const level = levels[n];
    const unlocked = !!level || n === 0;
    const active = level?.active;
    const best = level?.best;
    const star = starFor(n);
    const name = n === 0 ? "Обучение" : `Раунд ${n} · ${briefings[n]?.title ?? star.code}`;
    const info = active ? "В процессе" : best !== undefined ? "Рекорд · " + best : unlocked ? "Доступен" : "Закрыт";
    return `<button ${unlocked ? `data-level="${n}"` : "disabled"} ${n === current ? 'aria-current="step"' : ""}
      title="${name} · ${info}" aria-label="${name} · ${info}">
        <b>${roundNumber(n)}</b>
        ${icon(!unlocked ? "lock" : active || best === undefined ? "start" : "check")}
        ${n === 0 ? "<span>Обучение</span>" : ""}
        <small>${unlocked ? info : `<i style="background:${star.color}"></i>${star.code}`}</small>
      </button>`;
  };
  return `<div class="campaign-title"><strong>Проект «Маяк»</strong><span>${completed} из ${STORY_LEVELS} звёзд</span></div>
    ${journey(completed)}
    <div class="level-list">${tile(0)}${Array.from({ length: STORY_LEVELS }, (_, i) => tile(i + 1)).join("")}</div>
    <div class="endless"><b>∞</b> Свободный режим ${levels.length <= STORY_LEVELS ? `<small>После ${STORY_LEVELS}-го раунда</small>` : ""}</div>
    ${
      levels.length > STORY_LEVELS
        ? `<div class="level-list">${levels
            .slice(STORY_LEVELS + 1)
            .map((_, i) => tile(i + STORY_LEVELS + 1))
            .join("")}</div>`
        : ""
    }`;
}
