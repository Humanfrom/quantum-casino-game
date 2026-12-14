import type { QuantumSnapshot } from "../../quantum/snapshot";
import type { Deck } from "../deck";
import type { GameMode, PlayerId, Players } from "../player";
import type { QuantumCard } from "../quantum-card";

export type GamePhase = "idle" | "playing" | "won" | "finished";
export type GameLogEntry = { id: string; text: string };
export type { QuantumSnapshot } from "../../quantum/snapshot";

/** Shared group state in its joint basis; cardIndex identifies the observed member. */
export type QuantumOperationRecord = {
  id: string;
  cardId: string;
  cardIndex: number;
  action: "shiftPhase" | "evolve" | "measure";
  parameter: number;
  before: QuantumSnapshot;
  after: QuantumSnapshot;
  turn: number;
  playerId: PlayerId;
};

export type GameState = {
  deck: Deck | null;
  players: Players;
  mode: GameMode;
  activePlayerId: PlayerId;
  winner: PlayerId | null;
  awaitingHandoff: boolean;
  gameId: number;
  discard: QuantumCard[];
  selectedHandIndex: number | null;
  selectedHandIndices: number[];
  selectedTableIndices: number[];
  actionsLeft: number;
  turn: number;
  phase: GamePhase;
  log: GameLogEntry[];
  quantumHistory: QuantumOperationRecord[];
};

export type GameActions = {
  startGame: (mode?: GameMode) => void;
  confirmHandoff: () => void;
  selectHandCard: (index: number | null) => void;
  toggleHandCard: (index: number) => void;
  toggleTableCard: (index: number) => void;
  selectTableCards: (indices: number[]) => void;
  clearSelection: () => void;
  discardSelected: () => void;
  attackSelected: () => void;
  playCard: (handIndex: number, slotIndex: number) => void;
  playSelectedToSlot: (slotIndex: number) => void;
  replaceSlot: (handIndex: number, slotIndex: number) => void;
  discardCard: (handIndex: number) => void;
  shiftPhase: () => void;
  evolve: () => void;
  endTurn: () => void;
  performComputerAction: (gameId: number, turn: number) => void;
};

export type GameStore = GameState & GameActions;
export type GamePatch = Partial<GameState>;
