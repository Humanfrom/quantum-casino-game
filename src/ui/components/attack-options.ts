import { findAttacks } from "../../engine/game/attacks";
import { canHumanAct } from "../../scene/layout";
import type { GameStore } from "../../stores/game";
import { element } from "../dom";

/** Suggestions select an exact subset; points are awarded only by the attack command. */
export function renderAttackOptions(
  root: HTMLElement,
  state: GameStore,
  busy: boolean,
  select: (indices: number[]) => void
) {
  const list = element(root, "attack-options");
  list.replaceChildren();
  if (state.awaitingHandoff || state.players[state.activePlayerId].isComputer || state.phase !== "playing") return;
  const options = findAttacks(state.players[state.activePlayerId].table);
  for (const option of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "attack-option";
    button.dataset.attack = option.id;
    button.textContent = `${option.score.label} · +${option.score.points}`;
    button.title = `Выбрать поля ${option.indices.map((index) => index + 1).join(", ")}`;
    button.setAttribute(
      "aria-pressed",
      String(
        option.indices.length === state.selectedTableIndices.length &&
          option.indices.every((index) => state.selectedTableIndices.includes(index))
      )
    );
    button.disabled = busy || !canHumanAct(state);
    button.addEventListener("click", () => select(option.indices));
    list.append(button);
  }
  if (!options.length) {
    const label = document.createElement("span");
    label.textContent = "Соберите комбинацию от пары для атаки";
    list.append(label);
  }
}
