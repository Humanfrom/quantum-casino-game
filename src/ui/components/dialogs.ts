import { t, language } from "../../i18n";
import { help } from "./help";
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
import { icon, iconButton, logo } from "../icons";

export type DialogPage = "help" | "reset" | "analysis" | "history" | "inventory";

export type MenuPage = "language" | "levels" | "settings" | "exit";

function languages(firstRun = false) {
  const options = (["en", "ru"] as const).map((code) => {
    const selected = code === language;
    const name = code === "en" ? "English" : "Русский";
    const state = firstRun ? (selected ? "autofocus" : "") : `aria-pressed="${selected}"`;
    return `<button lang="${code}" data-language="${code}" ${state}>
    ${firstRun ? `<span aria-hidden="true">${code.toUpperCase()}</span>` : ""}${name}
    ${firstRun ? icon("arrow") : selected ? icon("check") : ""}</button>`;
  });
  return `<div class="languages" role="group" aria-label="${t("language")}">${options.join("")}</div>`;
}

export function menuDialog(page: MenuPage, progress: Progress) {
  const { sound, reduceMotion } = progress.data;
  if (page === "language") {
    return `<div class="language-intro">
      ${iconButton("close", "close")}
      <div class="signature">${logo} Quantum Fusion</div>
      <h2 id="title" lang="en">Choose your language</h2>
      <p lang="ru">Выберите язык</p>
      ${languages(true)}
      <small lang="en">You can change this in Settings.</small>
      <small lang="ru">Язык можно изменить в настройках.</small>
    </div>`;
  }
  const title = { levels: t("levelTitle"), settings: t("settings"), exit: t("exitQuestion") }[page];
  let body: string;
  if (page === "levels") {
    body = levelView(progress.data);
  } else if (page === "settings") {
    body = `<div class="language-setting"><h3>${icon("globe")}${t("language")}</h3>${languages()}</div><div class="settings">
    <button data-command="sound" role="switch" aria-checked="${sound}">${icon("sound")}${t("gameSounds")}<i></i></button>
    <button data-command="motion" role="switch" aria-checked="${reduceMotion}">${icon("wave")}${t("reduceMotion")}<i></i></button>
    </div><small>${progress.persistent ? t("settingsSaved") : t("settingsLost")}</small>`;
  } else {
    body = `<p>${progress.persistent ? t("saved") : t("storageUnavailable")}</p>
      <div class="buttons"><button data-command="close">${t("cancel")}</button><button class="primary" data-command="quit">${t("quit")}</button></div>`;
  }
  return dialogContent(title, body);
}

function dialogContent(title: string, body: string) {
  return `<div class="heading"><h2 id="title">${title}</h2>${iconButton("close", "close")}</div><div class="body">${body}</div>`;
}

export function dialogView(page: DialogPage, round: Round, action: QuantumAction) {
  const analysis = page === "analysis" || page === "history" || page === "inventory";
  const title = analysis ? t("wave") : page === "help" ? t("help") : t("resetQuestion");
  const tabs = analysis
    ? `<div class="tabs">
    <button data-command="analysis" aria-pressed="${page === "analysis"}">${icon("wave")}${t("state")}</button>
    <button data-command="history" aria-pressed="${page === "history"}">${icon("history")}${t("history")} · ${round.history.length}</button><button data-command="inventory" aria-pressed="${page === "inventory"}">${icon("cards")}${t("deck")}</button></div>`
    : "";
  const body =
    page === "inventory"
      ? inventory(round)
      : page === "analysis"
        ? inspection(round, action)
        : page === "history"
          ? historyView(round)
          : page === "help"
            ? help[language]
            : `<p>${t("resetHint")}</p>
      <div class="buttons"><button data-command="close">${t("cancel")}</button><button class="primary" data-command="retry">${t("restart")}</button></div>`;
  return dialogContent(title, tabs + body);
}

export function report(round: Round, score: Score) {
  const result = round.result!;
  const title = {
    stable: t("stable"),
    low: t("low"),
    high: t("high"),
    invalid: t("invalid")
  }[result.outcome];
  const text = {
    stable: t("restored"),
    low: t("tooLow"),
    high: t("tooHigh"),
    invalid: result.error
  }[result.outcome];
  const success = result.outcome === "stable";
  const ending = success && round.number === STORY_LEVELS;
  return `<small>${success ? t("victory") : t("defeat")} · ${t("round")} ${roundCount(round.number)}</small><h1>${ending ? t("projectComplete") : title}</h1>
    ${ending ? `<p class="finale">${finale[language]}</p>` : `<p>${text} · ${t("target")} ${formatRange(round.deal.min, round.deal.max)} ${t("quanta")}</p>`}
    <div class="equation"><code>${result.formula} = <strong>${result.value === null ? t("undefinedValue") : formatNumber(result.value)}</strong></code>
    ${iconButton("history", "operationHistory")}</div>
    <div class="score">
      <div><span>${icon("clock")}${t("time")} · ${formatTime(TIME_BUDGET)}</span><b>${formatTime(score.seconds)}</b><em>+${score.timeBonus}</em></div>
      <div><span>${icon("bolt")}${t("actions")}</span><b>${round.points}${success ? " × " + ACTION_VALUE : " / 20"}</b><em>+${score.actionBonus}</em></div>
      <div><span>${t("total")}</span><b>${score.total}</b></div>
    </div>
    ${ending || !success ? `<p class="again">${ending ? t("unlocked") : t("retryHint")}</p>` : ""}
    <div class="buttons">
    <button class="primary" data-command="${success ? "next" : "retry"}">${t("continueGame")}${icon(success ? "arrow" : "reset")}</button>
    <button data-command="menu">${icon("menu")}${t("menu")}</button>
    <button data-command="exit">${icon("exit")}${t("exit")}</button>
    </div>`;
}
