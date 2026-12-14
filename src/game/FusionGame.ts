import { Round, describe, type Action } from "../engine/game/round";
import type { QuantumAction } from "../engine/quantum/snapshot";
import { Reactor } from "../scene/Reactor";
import { Soundscape } from "./Soundscape";
import { element, setText } from "../ui/dom";
import { operations, shell } from "../ui/components/shell";
import { cardButton, chainView, tone } from "../ui/components/cards";
import { dialogView, report, type DialogPage } from "../ui/components/dialogs";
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
  private round = new Round();
  private preview: QuantumAction = "shiftPhase";

  constructor(private root: HTMLElement) {
    root.innerHTML = shell;
    this.reactor = new Reactor(root.querySelector("canvas")!);
    this.dialog = root.querySelector("dialog")!;
    const { signal } = this.events;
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
    this.draw();
  }

  private select(id: string) {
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
    const { command, card, remove, preview, inspect } = button.dataset;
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
    if (!this.reducedMotion.matches) {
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
      case "sound": {
        this.sound.toggle();
        const button = this.root.querySelector<HTMLButtonElement>('[data-command="sound"]')!;
        button.innerHTML = icon(this.sound.enabled ? "sound" : "muted");
        button.setAttribute("aria-pressed", String(this.sound.enabled));
        if (round.result?.outcome === "stable") this.sound.setHum(this.sound.enabled);
        return;
      }
      case "retry":
      case "next":
        this.dialog.close();
        this.round = command === "retry" ? new Round(round.number, round.deal) : new Round(round.number + 1);
        this.root.removeAttribute("data-outcome");
        this.reactor.setOutcome(null);
        this.sound.setHum(false);
        this.sound.play("deal");
        this.draw();
        element(this.root, "hand").scrollLeft = 0;
        window.scrollTo(0, 0);
        return;
      case "launch":
        error = round.launch();
        if (!error && round.result) {
          const { outcome } = round.result;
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
            this.reducedMotion.matches ? 0 : 850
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
        if (Object.hasOwn(operations, command)) error = round.act(command as Action);
    }
    if (error) {
      this.notify(error);
      return;
    }
    this.sound.play(command === "draw" ? "deal" : Object.hasOwn(operations, command) ? "quantum" : "select");
    this.draw();
    if (this.dialog.open) this.open("analysis");
    if (command === "(" || command === ")") this.reveal(".output");
    if (command === "draw" || command === "undo") this.reveal(".selected");
  }

  private keyboard = (event: KeyboardEvent) => {
    if (
      this.dialog.open ||
      this.round.result ||
      event.repeat ||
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

  private open(page: DialogPage) {
    const scrollTop = this.dialog.querySelector(".body")?.scrollTop ?? 0;
    this.dialog.innerHTML = dialogView(page, this.round, this.preview);
    if (!this.dialog.open) this.dialog.showModal();
    else if (page === "analysis") this.dialog.querySelector(".body")!.scrollTop = scrollTop;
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
    const { selected, hand, deal, result } = round;
    const values = {
      round: String(round.number).padStart(2, "0"),
      input: deal.input,
      range: deal.min + "–" + deal.max,
      count: hand.length,
      stock: round.deck.length,
      points: round.points,
      selected: describe(selected)
    };
    element(root, "range").classList.toggle("wide", deal.max >= 100);
    for (const [key, value] of Object.entries(values)) setText(root, key, String(value));
    root.querySelectorAll(".segments i").forEach((node, i) => node.classList.toggle("on", i < round.points));
    element(root, "hand").innerHTML =
      hand.map((card) => cardButton(card, selected === card, false)).join("") ||
      '<span class="empty">Возьмите карту или верните её из контура</span>';
    const { chain, formula } = chainView(round);
    element(root, "chain").innerHTML = chain;
    element(root, "formula").innerHTML = formula;
    element(root, "selected").className = tone(selected);
    element(root, "selector").innerHTML = round.cards
      .map(
        (card, i) =>
          `<option value="${card.id}" ${card === selected ? "selected" : ""}>${i < hand.length ? "Рука" : "Контур"} · ${i < hand.length ? i + 1 : i - hand.length + 1} · ${describe(card)}</option>`
      )
      .join("");
    element(root, "plot").innerHTML = plot(selected);
    for (const button of root.querySelectorAll<HTMLButtonElement>(".actions button")) {
      const action = button.dataset.command as Action;
      const issue = round.restriction(action);
      button.classList.toggle("unavailable", Boolean(issue));
      button.title = issue || operations[action] + " · " + describe(selected);
      button.disabled = !!result;
    }
    for (const button of root.querySelectorAll<HTMLButtonElement>(".tools .round-icon"))
      button.disabled = !round.chain.length;
    element(root, "report").hidden = !result || root.classList.contains("charging");
    if (result) element(root, "report").innerHTML = report(round);
  }

  dispose() {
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
