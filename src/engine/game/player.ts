import type { QuantumCard } from "./quantum-card";
import type { ScoreResult } from "./scoring";

export type PlayerId = 0 | 1;
export type GameMode = "human" | "computer";
export type TableSlot = QuantumCard | null;

export type PlayerState = {
  id: PlayerId;
  name: string;
  isComputer: boolean;
  hand: QuantumCard[];
  table: TableSlot[];
  score: ScoreResult;
  totalPoints: number;
};

export type Players = [PlayerState, PlayerState];
