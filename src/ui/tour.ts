import { language, t } from "../i18n";
import { tutorial } from "../game/tutorial";
import { element } from "./dom";
import { icon } from "./icons";

export class Tour {
  private readonly overlay: HTMLElement;
  private readonly tip: HTMLElement;
  private readonly spot: HTMLElement;
  private target?: HTMLElement;

  constructor(
    private root: HTMLElement,
    signal: AbortSignal
  ) {
    this.overlay = element(root, "tour");
    this.tip = this.overlay.querySelector(".tip")!;
    this.spot = this.overlay.querySelector(".spot")!;
    window.addEventListener("resize", this.place, { signal });
    window.addEventListener("scroll", this.place, { capture: true, signal });
    const observer = new ResizeObserver(this.place);
    observer.observe(this.tip);
    observer.observe(root);
    signal.addEventListener("abort", () => observer.disconnect());
  }

  show(index: number) {
    const step = tutorial[index];
    this.target = this.root.querySelector<HTMLElement>(step.target)!;
    for (const control of this.root.querySelectorAll<HTMLElement>("main button,main select")) {
      control.inert = control !== this.target;
    }
    this.overlay.hidden = false;
    this.spot.classList.toggle("circle", step.action === "launch");
    this.tip.innerHTML = `<div class="step">${t("tutorial")} · ${index + 1} / ${tutorial.length}
      <span>${tutorial.map((_, i) => `<i class="${i <= index ? "done" : ""}"></i>`).join("")}</span></div>
      <h2>${step.title[language]}</h2><p>${step.hint[language]}</p>
      ${step.action ? "" : `<div class="buttons"><button class="primary" data-command="guide">${t("next")} ${icon("arrow")}</button></div>`}`;
    this.target.scrollIntoView({ block: "nearest", inline: "nearest" });
    const box = this.target.getBoundingClientRect();
    if (
      box.top < 10 ||
      box.bottom > innerHeight - 10 ||
      Math.max(box.top, innerHeight - box.bottom) < this.tip.offsetHeight + 30
    ) {
      this.target.scrollIntoView({ block: box.top > innerHeight / 2 ? "end" : "start", inline: "nearest" });
    }
    const focus = step.action ? this.target : this.tip.querySelector("button")!;
    focus.focus({ preventScroll: true });
    this.place();
  }

  accepts(button: HTMLElement) {
    return button === this.target || this.tip.contains(button);
  }

  hide() {
    if (!this.target) return;
    this.overlay.hidden = true;
    this.target = undefined;
    for (const control of this.root.querySelectorAll<HTMLElement>("main [inert]")) control.inert = false;
  }

  private place = () => {
    if (!this.target) return;
    const { left, top, width, height, bottom } = this.target.getBoundingClientRect();
    const margin = 6;
    Object.assign(this.spot.style, {
      left: left - margin + "px",
      top: top - margin + "px",
      width: width + margin * 2 + "px",
      height: height + margin * 2 + "px"
    });
    const space = innerHeight - bottom;
    const h = this.tip.offsetHeight;
    const y = space >= h + 30 || space > top ? bottom + 20 : top - h - 20;
    const x = left + (width - this.tip.offsetWidth) / 2;
    this.tip.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + "px";
    this.tip.style.left = Math.max(12, Math.min(x, innerWidth - this.tip.offsetWidth - 12)) + "px";
  };
}
