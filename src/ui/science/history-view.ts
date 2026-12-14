import { observerId } from "../../engine/science/catalog";
import type { GameStore } from "../../stores/game";
import { html } from "../dom";
import { operationLabel } from "./formulas";
import { snapshotBlock } from "./inspection-view";

export function renderHistory(content: HTMLElement, state: GameStore) {
  const records = state.quantumHistory.filter((record) => record.playerId === observerId(state));
  if (!records.length) {
    content.append(
      html(
        '<p class="empty-state">Здесь появятся реальные изменения формулы после ваших операций и измерений. Предпросмотр не создаёт записей.</p>'
      )
    );
    return;
  }
  for (const record of records) {
    const details = html('<details class="operation-record"><summary></summary></details>') as HTMLDetailsElement;
    details.querySelector("summary")!.textContent =
      `${operationLabel(record.action)} · ${record.cardId} · ход ${record.turn}`;
    details.append(snapshotBlock(record.before, "ДО ОПЕРАЦИИ"), snapshotBlock(record.after, "ПОСЛЕ ОПЕРАЦИИ"));
    if (record === records[0]) details.open = true;
    content.append(details);
  }
}
