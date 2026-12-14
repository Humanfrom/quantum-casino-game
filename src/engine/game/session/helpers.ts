import type { Deck } from "../deck";
import type { PlayerId, Players, PlayerState, TableSlot } from "../player";
import type { QuantumCard } from "../quantum-card";
import { HAND_SIZE, TABLE_SIZE } from "../rules";
import { evaluatePokerHand } from "../scoring";
import type { GameLogEntry, GameState } from "./types";

let nextEventId = 1;
export const createEventId = () => `event-${nextEventId++}`;

export const createPlayer = (id: PlayerId, isComputer = false): PlayerState => ({
  id,
  name: isComputer ? "Компьютер" : `Игрок ${id + 1}`,
  isComputer,
  hand: [],
  table: Array.from({ length: TABLE_SIZE }, () => null),
  score: evaluatePokerHand([]),
  totalPoints: 0
});

export const clonePlayers = (players: Players): Players => {
  const clone = (player: PlayerState): PlayerState => ({ ...player, hand: [...player.hand], table: [...player.table] });
  return [clone(players[0]), clone(players[1])];
};

/** Refill the supplied hand; the shared deck is consumed in draw order. */
export const drawUpToHandSize = (deck: Deck, hand: QuantumCard[]): number => {
  let drawn = 0;
  while (hand.length < HAND_SIZE) {
    const card = deck.drawCard();
    if (!card) break;
    hand.push(card);
    drawn += 1;
  }
  return drawn;
};

export const scoreTable = (table: TableSlot[]) => evaluatePokerHand(table.flatMap((card) => card?.cards ?? []));

export const resolveResult = (deck: Deck | null, players: Players): Pick<GameState, "phase" | "winner"> => {
  const allSpent =
    deck &&
    deck.cards.length === 0 &&
    players.every((player) => player.hand.length === 0 && player.table.every((card) => card === null));
  if (allSpent) {
    const difference = players[0].totalPoints - players[1].totalPoints;
    return { phase: "finished", winner: difference === 0 ? null : difference > 0 ? 0 : 1 };
  }
  return { phase: "playing", winner: null };
};

export const addLog = (log: GameLogEntry[], text: string): GameLogEntry[] =>
  [{ id: createEventId(), text }, ...log].slice(0, 10);

export const logResult = (log: GameLogEntry[], result: ReturnType<typeof resolveResult>, players: Players) =>
  result.phase === "playing"
    ? log
    : addLog(log, result.winner === null ? "Партия завершена. Ничья!" : `${players[result.winner].name} побеждает!`);

export const isTurn = (state: GameState, computer = false) =>
  state.phase === "playing" && !state.awaitingHandoff && state.players[state.activePlayerId].isComputer === computer;
export const canSpendAction = (state: GameState, computer = false) => isTurn(state, computer) && state.actionsLeft > 0;
export const cardName = (card: QuantumCard) =>
  card.isEntangled ? "Квантовая карта" : (card.cards[0]?.toString() ?? "Карта");

export const clearedSelection = () => ({
  selectedHandIndex: null,
  selectedHandIndices: [] as number[],
  selectedTableIndices: [] as number[]
});
