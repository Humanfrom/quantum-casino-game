import { element } from "../dom";

const desktop = () => window.matchMedia("(min-width: 1001px)").matches;
const shell = (root: HTMLElement) =>
  root.matches(".lab-shell") ? root : root.querySelector<HTMLElement>(".lab-shell")!;
export const scienceIsOpen = (root: HTMLElement) =>
  desktop() ? !shell(root).classList.contains("science-collapsed") : shell(root).classList.contains("science-open");

export function setScienceOpen(root: HTMLElement, open: boolean) {
  const layout = shell(root);
  layout.classList.toggle("science-collapsed", !open);
  layout.classList.toggle("science-open", open);
  element(layout, "science-toggle").setAttribute("aria-expanded", String(open));
  window.dispatchEvent(new Event("resize"));
}
