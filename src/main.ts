import "./index.css";
import { CasinoGame } from "./game/CasinoGame";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Не найден контейнер игры.");
const game = new CasinoGame(root);

const onPageHide = (event: PageTransitionEvent) => {
  if (!event.persisted) game.dispose();
};
window.addEventListener("pagehide", onPageHide);
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    window.removeEventListener("pagehide", onPageHide);
    game.dispose();
  });
