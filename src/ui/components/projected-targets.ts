import type { ScreenTarget } from "../../scene/CasinoScene";
import type { PickTarget } from "../../scene/layout";

export class ProjectedTargets {
  private readonly buttons = new Map<string, HTMLButtonElement>();
  constructor(
    private readonly layer: HTMLElement,
    private readonly pick: (target: PickTarget) => void,
    private readonly focus: (target: PickTarget | null) => void,
    private readonly signal: AbortSignal
  ) {}
  update(targets: ScreenTarget[], busy: boolean) {
    const live = new Set(targets.map((target) => target.key));
    for (const target of targets) {
      let button = this.buttons.get(target.key);
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "scene-target";
        button.dataset.target = target.key;
        const pick = target.target;
        button.addEventListener("click", () => this.pick(pick), { signal: this.signal });
        button.addEventListener("focus", () => this.focus(pick), { signal: this.signal });
        button.addEventListener("blur", () => this.focus(null), { signal: this.signal });
        this.buttons.set(target.key, button);
        this.layer.append(button);
      }
      button.setAttribute("aria-label", target.label);
      button.setAttribute("aria-pressed", String(target.selected));
      button.disabled = busy && target.target.kind !== "deck";
      Object.assign(button.style, {
        transform: `translate3d(${target.x}px,${target.y}px,0)`,
        width: `${target.width}px`,
        height: `${target.height}px`
      });
    }
    for (const [key, button] of this.buttons)
      if (!live.has(key)) {
        button.remove();
        this.buttons.delete(key);
      }
  }
}
