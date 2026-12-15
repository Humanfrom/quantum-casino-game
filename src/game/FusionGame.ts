import { starFor, STORY_LEVELS } from "../engine/game/campaign";
import { isLanguage, setLanguage, t, type Language } from "../i18n";
import { rangeParts } from "../engine/game/expression";
import { briefingView, roundCount } from "../ui/components/campaign";
import { Round, describe, type Action } from "../engine/game/round";
import type { QuantumAction } from "../engine/quantum/snapshot";
import { Reactor } from "../scene/Reactor";
import { RoundClock, formatTime, scoreRound } from "../engine/game/score";
import { Progress } from "./progress";
import { tutorial, applyStep } from "./tutorial";
import { Tour } from "../ui/tour";
import { Soundscape } from "./Soundscape";
import { element, setText } from "../ui/dom";
import { localizeShell, operations, shell } from "../ui/components/shell";
import { cardButton, chainView, tone } from "../ui/components/cards";
import { dialogView, menuDialog, report, type MenuPage, type DialogPage } from "../ui/components/dialogs";
import { icon } from "../ui/icons";
import { plot } from "../ui/science/plot";

export class FusionGame {
  private readonly sound = new Soundscape();
  private readonly reactor: Reactor;
  private readonly dialog: HTMLDialogElement;
  private readonly events = new AbortController();
  private timer = 0;
  private ignitionTimer = 0;
  private reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly progress = new Progress();
  private readonly clock = new RoundClock();
  private readonly tour: Tour;
  private step = 0;
  private briefingLevel = 0;
  private round = new Round(0);
  private preview: QuantumAction = "shiftPhase";

  constructor(private root: HTMLElement) {
    root.dataset.screen = "menu";
    root.innerHTML = shell;
    this.localize(this.progress.data.language ?? "en");
    this.reactor = new Reactor(root.querySelector("canvas")!);
    this.dialog = root.querySelector("dialog")!;
    const { signal } = this.events;
    this.tour = new Tour(root, signal);
    this.sound.enabled = this.progress.data.sound;
    this.reactor.reduceMotion = this.progress.data.reduceMotion;
    this.showSettings();
    root.addEventListener("click", this.click, { signal });
    root.addEventListener(
      "contextmenu",
      (event) => {
        const id = (event.target as Element).closest<HTMLElement>("[data-card]")?.dataset.card;
        if (!id) return;
        event.preventDefault();
        this.select(id);
      },
      { signal }
    );
    element(root, "selector").addEventListener(
      "change",
      (event) => this.select((event.target as HTMLSelectElement).value),
      { signal }
    );
    for (const list of root.querySelectorAll<HTMLElement>(".scroll")) {
      list.addEventListener(
        "wheel",
        (event) => {
          if (!event.deltaY || event.deltaX || list.scrollWidth <= list.clientWidth) return;
          event.preventDefault();
          list.scrollLeft += event.deltaY;
        },
        { passive: false, signal }
      );
    }
    window.addEventListener("keydown", this.keyboard, { signal });
    const interval = window.setInterval(() => {
      if (this.playing) this.updateClock();
    }, 300);
    signal.addEventListener("abort", () => window.clearInterval(interval));
    document.addEventListener(
      "visibilitychange",
      () => {
        if (!this.playing) return;
        if (document.hidden) this.pause();
        else this.clock.start();
      },
      { signal }
    );
    this.menu();
    if (!this.progress.data.language) {
      // Dismissing the first-run dialog by any means keeps English.
      this.progress.setLanguage("en");
      this.open("language");
    }
  }

  private localize(language: Language) {
    setLanguage(language);
    document.documentElement.lang = language;
    document.title = t("pageTitle");
    document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = t("description");
    localizeShell(this.root);
  }

  private get playing() {
    return this.root.dataset.screen === "play" && !this.round.result;
  }

  private get reduce() {
    return this.reducedMotion.matches || this.reactor.reduceMotion;
  }

  private showSettings() {
    this.root.classList.toggle("reduce", this.reactor.reduceMotion);
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('.round-icon[data-command="sound"]')) {
      button.innerHTML = icon(this.sound.enabled ? "sound" : "muted");
      button.setAttribute("aria-pressed", String(this.sound.enabled));
    }
    for (const button of this.dialog.querySelectorAll<HTMLButtonElement>('[role="switch"]')) {
      button.setAttribute(
        "aria-checked",
        String(button.dataset.command === "sound" ? this.sound.enabled : this.reactor.reduceMotion)
      );
    }
  }

  private updateClock() {
    const display = element(this.root, "elapsed");
    const text = formatTime(Math.floor(this.clock.elapsed / 1000));
    if (display.textContent !== text) display.textContent = text;
  }

  private pause() {
    if (!this.playing) return;
    this.clock.pause();
    this.progress.save(this.round, this.clock.elapsed, this.step);
  }

  private changeScreen(screen: "menu" | "play" | "exit" | "story") {
    this.dialog.close();
    this.tour.hide();
    this.sound.setHum(false);
    this.root.removeAttribute("data-outcome");
    this.root.dataset.screen = screen;
    this.reactor.paused = screen === "exit";
    this.reactor.setOutcome(null);
    element(this.root, "report").hidden = true;
    element(this.root, "notice").hidden = true;
    window.scrollTo(0, 0);
  }

  private menu() {
    this.pause();
    this.changeScreen("menu");
    this.setStar(this.progress.data.current);
    this.menuLabels();
  }

  private menuLabels() {
    const { current, levels } = this.progress.data;
    setText(this.root, "start-label", levels.length ? t("continueGame") : t("start"));
    const checkpoint =
      current === 0
        ? `${t("tutorial")} · ${STORY_LEVELS} ${t("levelCount")} + ∞`
        : current > STORY_LEVELS
          ? `${t("round")} ${current} · ${t("freePlay")} ∞`
          : `${t("round")} ${current} ${t("of")} ${STORY_LEVELS}${levels[current].active ? " · " + t("inProgress") : ""}`;
    setText(this.root, "checkpoint", checkpoint);
    if (!this.progress.persistent) this.notify(t("saveWarning"));
  }

  private setStar(number: number) {
    const { code, color } = starFor(number);
    this.root.style.setProperty("--starlight", color);
    setText(this.root, "star-id", code);
    this.reactor.setColor(color);
  }

  private visit(number: number) {
    if (number > STORY_LEVELS || this.progress.data.levels[number]?.active) {
      this.start(number);
      return;
    }
    this.briefingLevel = number;
    this.changeScreen("story");
    this.setStar(number);
    const briefing = element(this.root, "briefing");
    briefing.innerHTML = briefingView(number);
    briefing.querySelector("button")!.focus({ preventScroll: true });
  }

  private showTarget({ input, min, max }: Round["deal"]) {
    const [low, separator, high] = rangeParts(min, max);
    const range = element(this.root, "range");
    const length = low.length + high.length + 1;
    range.classList.toggle("wide", length > 5);
    range.classList.toggle("long", length > 8);
    range.innerHTML = `<b data-prefix="${t("from")}">${low}</b><i>${separator}</i><b data-prefix="${t("to")}">${high}</b>`;
    range.setAttribute("aria-label", `${t("from")} ${low} ${t("to")} ${high}`);
    element(this.root, "input").classList.toggle("wide", input >= 1000);
    setText(this.root, "input", String(input));
  }

  private start(number: number, resume = true) {
    const { round, elapsed, step } = this.progress.enter(number, resume);
    this.round = round;
    this.step = number === 0 && step < tutorial.length ? step : 0;
    for (let i = 0; i < this.step; i++) applyStep(round, i);
    this.changeScreen("play");
    this.setStar(number);
    this.showTarget(round.deal);
    element(this.root, "hand").scrollLeft = 0;
    element(this.root, "chain").scrollLeft = 0;
    this.clock.reset(elapsed);
    if (!document.hidden) this.clock.start();
    this.sound.play("deal");
    this.draw();
    if (!this.progress.persistent) this.notify(t("tempSave"));
  }

  private guide() {
    const action = tutorial[this.step].action;
    if (action === "launch") {
      this.execute("launch");
      return;
    }
    this.sound.unlock();
    this.sound.play(action === "evolve" ? "quantum" : action === "draw" ? "deal" : "select");
    applyStep(this.round, this.step);
    this.step++;
    this.draw();
  }

  private select(id: string) {
    if (!this.playing || this.round.number === 0) return;
    this.round.select(id);
    this.draw();
    this.reveal(".selected");
  }

  private reveal(selector: string) {
    this.root.querySelector(selector)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  private click = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target === this.dialog) {
      this.dialog.close();
      return;
    }
    const button = target.closest("button");
    if (!button) return;
    if (this.playing && this.round.number === 0 && button.closest("main,#tour")) {
      if (this.tour.accepts(button)) this.guide();
      return;
    }
    const { command, card, remove, preview, inspect, level, language } = button.dataset;
    if (isLanguage(language)) {
      this.progress.setLanguage(language);
      this.localize(language);
      this.menuLabels();
      if (this.dialog.dataset.page === "language") {
        this.dialog.close();
        element(this.root, "start-label").closest("button")!.focus({ preventScroll: true });
      } else {
        this.open("settings");
        this.dialog.querySelector<HTMLButtonElement>('[data-language][aria-pressed="true"]')?.focus();
      }
      return;
    }
    if (level !== undefined) {
      this.sound.unlock();
      this.visit(Number(level));
      return;
    }
    if (inspect) {
      this.round.select(inspect);
      this.draw();
      this.open("analysis");
      this.dialog.querySelector(".body")!.scrollTop = 0;
    } else if (preview) {
      this.preview = preview as QuantumAction;
      this.open("analysis");
    } else if (command) this.execute(command);
    else if (card) this.move(card);
    else if (remove) {
      this.round.remove(Number(remove));
      this.draw();
    }
  };

  private move(id: string) {
    this.sound.unlock();
    this.sound.play("select");
    const card = this.root.querySelector<HTMLElement>('[data-card="' + id + '"]')!;
    const from = card.getBoundingClientRect();
    this.round.move(id);
    this.draw();
    this.reveal(".selected");
    const destination = this.root.querySelector<HTMLElement>(".selected")!;
    destination.focus({ preventScroll: true });
    if (!this.reduce) {
      const to = destination.getBoundingClientRect();
      // The moving copy can cross the two scrollable containers without clipping.
      const ghost = card.cloneNode(true) as HTMLElement;
      ghost.classList.add("transfer");
      ghost.inert = true;
      ghost.removeAttribute("data-card");
      Object.assign(ghost.style, {
        left: from.left + "px",
        top: from.top + "px",
        width: from.width + "px",
        height: from.height + "px",
        fontSize: from.width * 0.4 + "px"
      });
      this.root.append(ghost);
      const move = ghost.animate(
        [
          { transform: "none" },
          {
            transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width},${to.height / from.height})`,
            opacity: 0.35
          }
        ],
        { duration: 235, easing: "cubic-bezier(.18,.75,.25,1)" }
      );
      move.onfinish = () => ghost.remove();
    }
  }

  private execute(command: string) {
    const round = this.round;
    if (this.root.classList.contains("charging")) return;
    this.sound.unlock();
    let error: string | undefined;
    element(this.root, "notice").hidden = true;
    switch (command) {
      case "close":
        this.dialog.close();
        return;
      case "help":
      case "analysis":
      case "inventory":
      case "history":
      case "reset":
        this.open(command);
        return;
      case "levels":
      case "exit":
      case "settings":
        this.open(command);
        return;
      case "sound":
      case "motion":
        if (command === "sound") {
          this.sound.toggle();
          this.sound.setHum(this.root.dataset.outcome === "stable" && this.sound.enabled);
        } else this.reactor.reduceMotion = !this.reactor.reduceMotion;
        this.progress.settings(this.sound.enabled, this.reactor.reduceMotion);
        this.showSettings();
        return;
      case "menu":
        this.menu();
        return;
      case "quit":
        this.changeScreen("exit");
        setText(this.root, "exit-note", this.progress.persistent ? t("exitSaved") : t("exitLost"));
        if (window.opener) window.close();
        return;
      case "start":
      case "next":
        this.visit(this.progress.data.current);
        return;
      case "begin":
        this.start(this.briefingLevel);
        return;
      case "retry":
        this.start(round.number, false);
        return;
      case "launch":
        error = round.launch();
        if (!error && round.result) {
          const { outcome } = round.result;
          this.clock.pause();
          this.tour.hide();
          const score = scoreRound(outcome, this.clock.elapsed, round.points);
          this.progress.finish(round, score.total);
          element(this.root, "report").innerHTML = report(round, score);
          this.root.classList.add("charging");
          this.root.inert = true;
          this.sound.play("quantum");
          this.draw();
          this.reveal(".output");
          this.ignitionTimer = window.setTimeout(
            () => {
              this.root.classList.remove("charging");
              this.root.inert = false;
              this.reactor.setOutcome(outcome);
              this.root.dataset.outcome = outcome;
              this.sound.play(outcome);
              this.sound.setHum(outcome === "stable");
              element(this.root, "report").hidden = false;
              this.root.querySelector<HTMLElement>(".report .primary")?.focus({ preventScroll: true });
              window.scrollTo(0, 0);
            },
            this.reduce ? 0 : 850
          );
          return;
        }
        break;
      case "draw":
        error = round.draw();
        break;
      case "(":
      case ")":
        error = round.bracket(command);
        break;
      case "undo":
        round.remove();
        break;
      case "trash":
        round.clear();
        break;
      default:
        if (operations.includes(command as Action)) error = round.act(command as Action);
    }
    if (error) {
      this.notify(error);
      return;
    }
    this.sound.play(command === "draw" ? "deal" : operations.includes(command as Action) ? "quantum" : "select");
    this.draw();
    if (this.dialog.open) this.open("analysis");
    if (command === "(" || command === ")") this.reveal(".output");
    if (command === "draw" || command === "undo") this.reveal(".selected");
  }

  private keyboard = (event: KeyboardEvent) => {
    if (this.dialog.open || event.repeat || this.root.classList.contains("charging")) return;
    if (event.key === "Escape" && this.root.dataset.screen !== "menu") {
      this.menu();
      return;
    }
    if (
      !this.playing ||
      this.round.number === 0 ||
      event.altKey ||
      event.metaKey ||
      event.target instanceof HTMLSelectElement
    )
      return;
    if (event.ctrlKey) {
      if (event.key === "Enter") {
        event.preventDefault();
        this.execute("launch");
      }
      return;
    }
    const commands: Record<string, string> = { KeyQ: "shiftPhase", KeyE: "evolve", KeyD: "draw", Backspace: "undo" };
    const action = event.key === "(" || event.key === ")" ? event.key : commands[event.code];
    if (action) {
      event.preventDefault();
      this.execute(action);
    } else if (/^Digit[1-9]$/.test(event.code)) {
      const card = this.round.hand[Number(event.code.slice(-1)) - 1];
      if (card) {
        if (event.shiftKey) this.select(card.id);
        else this.move(card.id);
      }
    }
  };

  private open(page: DialogPage | MenuPage) {
    this.dialog.dataset.page = page;
    const scrollTop = this.dialog.querySelector(".body")?.scrollTop ?? 0;
    this.dialog.innerHTML =
      page === "levels" || page === "settings" || page === "exit" || page === "language"
        ? menuDialog(page, this.progress)
        : dialogView(page, this.round, this.preview);
    if (!this.dialog.open) this.dialog.showModal();
    else if (page === "analysis") this.dialog.querySelector(".body")!.scrollTop = scrollTop;
    if (page === "levels") this.dialog.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }

  private notify(text: string) {
    const notice = element(this.root, "notice");
    notice.textContent = text;
    notice.hidden = false;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => (notice.hidden = true), 2700);
  }

  private draw() {
    const { root, round } = this;
    const { selected, hand, result } = round;
    const values = {
      round: roundCount(round.number),
      count: hand.length,
      stock: round.deck.length,
      points: round.points,
      selected: describe(selected)
    };
    for (const [key, value] of Object.entries(values)) setText(root, key, String(value));
    root.querySelectorAll(".segments i").forEach((node, i) => node.classList.toggle("on", i < round.points));
    element(root, "hand").innerHTML =
      hand.map((card) => cardButton(card, selected === card, false)).join("") ||
      `<span class="empty">${t("emptyHand")}</span>`;
    const { chain, formula } = chainView(round);
    element(root, "chain").innerHTML = chain;
    element(root, "formula").innerHTML = formula;
    element(root, "selected").className = tone(selected);
    element(root, "selector").innerHTML = round.cards
      .map(
        (card, i) =>
          `<option value="${card.id}" ${card === selected ? "selected" : ""}>${i < hand.length ? t("hand") : t("chain")} · ${i < hand.length ? i + 1 : i - hand.length + 1} · ${describe(card)}</option>`
      )
      .join("");
    element(root, "plot").innerHTML = plot(selected);
    for (const button of root.querySelectorAll<HTMLButtonElement>(".actions button")) {
      const action = button.dataset.command as Action;
      const issue = round.restriction(action);
      button.classList.toggle("unavailable", Boolean(issue));
      button.title = issue || t(action) + " · " + describe(selected);
      button.disabled = !!result;
    }
    for (const button of root.querySelectorAll<HTMLButtonElement>(".tools .round-icon"))
      button.disabled = !round.chain.length;
    element(root, "report").hidden = !result || root.classList.contains("charging");
    this.updateClock();
    if (this.playing) {
      if (round.number === 0) this.tour.show(this.step);
      this.progress.save(round, this.clock.elapsed, this.step);
    }
  }

  dispose() {
    this.pause();
    this.events.abort();
    window.clearTimeout(this.timer);
    window.clearTimeout(this.ignitionTimer);
    this.root.inert = false;
    this.root.classList.remove("charging");
    this.root.removeAttribute("data-outcome");
    this.reactor.dispose();
    this.sound.dispose();
    this.root.replaceChildren();
  }
}
