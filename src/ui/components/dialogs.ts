import type { GameStore } from "../../stores/game";
import { element, setText } from "../dom";
import { icon } from "../icons";

export const dialogsMarkup = () => `
  <dialog class="lab-dialog" id="rules-dialog">
    <button class="dialog-close icon-button" data-close="rules-dialog" aria-label="Закрыть правила">${icon("close")}</button>
    <span class="section-label">ПРОТОКОЛ ЭКСПЕРИМЕНТА</span><h2>Управление состояниями</h2>
    <div class="rules-grid">
      <article><h3>01 / Подготовка</h3><p>У каждого наблюдателя пять карт и своё поле. Два действия за ход: выложить, заменить, сбросить выделенные карты, выполнить атаку или применить оператор.</p></article>
      <article><h3>02 / Исследование</h3><p>Научная панель показывает вероятности, фазы, формулу группы и связи. Просмотр и предпросмотр бесплатны. Нажмите на колоду: слева откроются все карты вне сброса и известные связи.</p></article>
      <article><h3>03 / Операторы</h3><p>Сдвиг фаз сохраняет текущие проценты, но меняет интерференцию при эволюции. Перед применением можно сравнить текущее и предсказанное состояния.</p></article>
      <article><h3>04 / Измерение</h3><p>При выкладывании выбирается один совместный исход группы. Носители получают разные карты. Рука пополняется в конце хода.</p></article>
    </div>
    <p>Соберите на поле комбинацию от пары и выше, выделите её карты и нажмите «Атака». Карты уйдут в сброс, а очки добавятся к вашему общему счёту. Атака или сброс выделенных карт стоят одно действие. Партия завершается, когда резерв, обе руки и оба поля пусты. Побеждает больший суммарный счёт за атаки; равенство — ничья.</p>
    <div class="scoring-guide">Пара 3 · Две пары 5 · Тройка 7 · Стрит 9 · Флэш 10 · Фулл-хаус 13 · Каре 17 · Стрит-флэш 20</div>
    <button class="primary-button" data-close="rules-dialog">Начать наблюдение ${icon("arrow")}</button>
  </dialog>
  <dialog class="lab-dialog compact-dialog" id="handoff-dialog">
    ${icon("user")}<span class="section-label">СМЕНА НАБЛЮДАТЕЛЯ</span><h2 id="handoff-name"></h2>
    <p>Передайте устройство следующему игроку. Карты, связи и научные данные скрыты до подтверждения.</p>
    <button class="primary-button" data-action="handoff">Показать мои карты ${icon("arrow")}</button>
  </dialog>
  <dialog class="lab-dialog compact-dialog" id="result-dialog">
    <button class="dialog-close icon-button" data-close="result-dialog" aria-label="Посмотреть поле">${icon("close")}</button>
    <span class="section-label">ЭКСПЕРИМЕНТ ЗАВЕРШЁН</span><h2 id="result-title"></h2><p id="result-description"></p>
    <div id="result-scores" class="result-scores"></div><button class="primary-button" data-action="newGame">Новый эксперимент ${icon("arrow")}</button>
  </dialog>
  <dialog class="lab-dialog" id="history-dialog">
    <button class="dialog-close icon-button" data-close="history-dialog" aria-label="Закрыть журнал">${icon("close")}</button>
    <span class="section-label">ПРОТОКОЛ НАБЛЮДЕНИЯ</span><h2>Журнал ходов</h2><ol id="game-log"></ol>
  </dialog>`;

export class Dialogs {
  private gameId = -1;
  private result = "";
  constructor(
    private readonly root: HTMLElement,
    signal: AbortSignal
  ) {
    this.dialog("handoff-dialog").addEventListener("cancel", (event) => event.preventDefault(), { signal });
    for (const dialog of root.querySelectorAll<HTMLDialogElement>("dialog"))
      dialog.addEventListener(
        "click",
        (event) => {
          if (event.target !== dialog || dialog.id === "handoff-dialog") return;
          const rect = dialog.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            dialog.close();
        },
        { signal }
      );
  }
  private dialog(id: string) {
    return element<HTMLDialogElement>(this.root, id);
  }
  get open() {
    return Boolean(this.root.querySelector("dialog[open]"));
  }
  show(id: string) {
    if (!this.dialog(id).open) this.dialog(id).showModal();
  }
  close(id: string) {
    this.dialog(id).close();
  }
  update(state: GameStore) {
    if (state.gameId !== this.gameId) {
      this.gameId = state.gameId;
      this.result = "";
      for (const dialog of this.root.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close();
    }
    const log = element(this.root, "game-log");
    log.replaceChildren(
      ...state.log.map((record) => {
        const row = document.createElement("li");
        row.textContent = record.text;
        return row;
      })
    );
    if (state.awaitingHandoff) {
      setText(this.root, "handoff-name", `Ход: ${state.players[state.activePlayerId].name}`);
      this.show("handoff-dialog");
    } else this.close("handoff-dialog");
    if (!["won", "finished"].includes(state.phase) || this.result === `${state.gameId}`) return;
    this.result = `${state.gameId}`;
    setText(
      this.root,
      "result-title",
      state.winner === null ? "Одинаковый результат" : `${state.players[state.winner].name} побеждает!`
    );
    setText(this.root, "result-description", "Все карты отправлены в сброс. Сравниваем накопленные очки за атаки.");
    element(this.root, "result-scores").replaceChildren(
      ...state.players.map((player) => {
        const node = document.createElement("div");
        node.textContent = `${player.name} — ${player.totalPoints} очков`;
        return node;
      })
    );
    this.show("result-dialog");
  }
}
