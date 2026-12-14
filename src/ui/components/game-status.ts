import { selectedAttack } from "../../engine/game/attacks";
import type { GameStore } from "../../stores/game";
import { canHumanAct } from "../../scene/layout";
import { element, setText } from "../dom";

export function renderGameStatus(root: HTMLElement, state: GameStore, busy: boolean) {
  const active = state.players[state.activePlayerId];
  const finished = state.phase === "won" || state.phase === "finished";
  const human = state.phase === "playing" && !state.awaitingHandoff && !active.isComputer;
  const canAct = canHumanAct(state) && !busy;
  const selected = active.hand[state.selectedHandIndex ?? -1];
  const quantum =
    canAct && state.selectedHandIndices.length === 1 && selected?.isEntangled && !selected.state?.collapsed;
  const attack = selectedAttack(active.table, state.selectedTableIndices);
  const selectionCount = state.selectedHandIndices.length + state.selectedTableIndices.length;
  const leadingScore = Math.max(1, ...state.players.map((player) => player.totalPoints));
  for (const player of state.players) {
    element(root, `player-${player.id}`).classList.toggle("is-active", !finished && player.id === state.activePlayerId);
    setText(root, `name-${player.id}`, player.name);
    setText(root, `score-${player.id}`, String(player.totalPoints).padStart(2, "0"));
    setText(root, `turn-${player.id}`, !finished && player.id === state.activePlayerId ? "ХОДИТ" : "");
    setText(root, `combination-${player.id}`, `На поле: ${player.score.label}`);
    setText(root, `hand-count-${player.id}`, `${player.hand.length} карт`);
    element(root, `progress-${player.id}`).style.width = `${(player.totalPoints / leadingScore) * 100}%`;
  }
  setText(root, "round-label", `ХОД ${String(state.turn).padStart(2, "0")}`);
  setText(
    root,
    "turn-label",
    finished
      ? "Эксперимент завершён"
      : active.isComputer
        ? "Ход компьютера"
        : state.awaitingHandoff
          ? "Смена наблюдателя"
          : state.mode === "computer"
            ? "Ваш ход"
            : `Ход: ${active.name}`
  );
  setText(root, "deck-count", String(state.deck?.cards.length ?? 0));
  setText(root, "discard-count", String(state.discard.length));
  setText(root, "remaining-badge", String(52 - state.discard.length));
  element<HTMLButtonElement>(root, "phase-button").disabled = !quantum;
  element<HTMLButtonElement>(root, "evolve-button").disabled = !quantum;
  element<HTMLButtonElement>(root, "discard-button").disabled = !canAct || selectionCount === 0;
  element<HTMLButtonElement>(root, "clear-selection").disabled = selectionCount === 0 || !human;
  element<HTMLButtonElement>(root, "attack-button").disabled = !canAct || !attack;
  element<HTMLButtonElement>(root, "end-turn-button").disabled = !human || busy;
  setText(root, "discard-selection-count", selectionCount ? String(selectionCount) : "");
  setText(root, "attack-points", attack ? `${attack.score.label} · +${attack.score.points}` : "Выберите комбинацию");
  setText(root, "end-turn-text", finished ? "Завершено" : active.isComputer ? "Ход компьютера" : "Завершить ход");
  setText(root, "actions-label", `${finished ? 0 : state.actionsLeft} / 2 действия`);
  const hint = finished
    ? "Победитель определяется по сумме очков за атаки"
    : state.awaitingHandoff
      ? "Передайте устройство"
      : active.isComputer
        ? "Наблюдаем за действиями компьютера"
        : busy
          ? "Переход состояния…"
          : !state.actionsLeft
            ? "Завершите ход, чтобы добрать карты"
            : state.selectedTableIndices.length
              ? attack
                ? `Атака: ${attack.score.label}, +${attack.score.points} очков. Карты уйдут в сброс.`
                : `Выбрано на поле: ${state.selectedTableIndices.length}. Сбросьте карты или дополните комбинацию.`
              : state.selectedHandIndices.length > 1
                ? `Выбрано в руке: ${state.selectedHandIndices.length}. Можно сбросить все выделенные за одно действие.`
                : selected
                  ? "Выберите поле для выкладывания или замените карту. Для выбора карт поля снимите выделение руки."
                  : "Выбирайте карты руки или поля для сброса. Соберите комбинацию и выполните атаку.";
  setText(root, "interaction-hint", hint);
}
