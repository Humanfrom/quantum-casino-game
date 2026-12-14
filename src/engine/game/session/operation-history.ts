import { createEventId } from "./helpers";
import type { QuantumCard } from "../quantum-card";
import type { GameState, QuantumOperationRecord, QuantumSnapshot } from "./types";

/** Freeze copies so later shared-state changes cannot rewrite the experiment log. */
const immutableSnapshot = (source: QuantumSnapshot): QuantumSnapshot => {
  const snapshot = structuredClone(source);
  snapshot.amplitudes.forEach(Object.freeze);
  Object.freeze(snapshot.amplitudes);
  Object.freeze(snapshot.probabilities);
  Object.freeze(snapshot.phases);
  return Object.freeze(snapshot);
};

export const recordOperation = (
  state: GameState,
  card: QuantumCard,
  action: QuantumOperationRecord["action"],
  parameter: number,
  before: QuantumSnapshot,
  after: QuantumSnapshot
): QuantumOperationRecord[] => {
  const record: QuantumOperationRecord = {
    id: createEventId(),
    cardId: card.id,
    cardIndex: card.index,
    action,
    parameter,
    before: immutableSnapshot(before),
    after: immutableSnapshot(after),
    turn: state.turn,
    playerId: state.activePlayerId
  };
  Object.freeze(record);
  return [record, ...state.quantumHistory].slice(0, 12);
};
