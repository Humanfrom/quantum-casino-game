import { Deck } from "../deck";
import type { GameMode, PlayerId, Players } from "../player";
import { ACTIONS_PER_TURN } from "../rules";
import { dealInitialHands } from "./initial-deal";
import {
  addLog,
  clearedSelection,
  clonePlayers,
  createPlayer,
  drawUpToHandSize,
  logResult,
  resolveResult
} from "./helpers";
import type { GamePatch, GameState } from "./types";

export const initialGameState = (): GameState => ({
  deck: null,
  players: [createPlayer(0), createPlayer(1, true)],
  mode: "computer",
  activePlayerId: 0,
  winner: null,
  awaitingHandoff: false,
  gameId: 0,
  discard: [],
  ...clearedSelection(),
  actionsLeft: ACTIONS_PER_TURN,
  turn: 0,
  phase: "idle",
  log: [],
  quantumHistory: []
});

export const startSession = (mode: GameMode, gameId: number): GameState => {
  const deck = new Deck({ fill: true });
  const players: Players = [createPlayer(0), createPlayer(1, mode === "computer")];
  dealInitialHands(deck, players);
  return {
    ...initialGameState(),
    deck,
    players,
    mode,
    gameId,
    turn: 1,
    phase: "playing",
    log: addLog(
      [],
      `Партия началась: Игрок 1 против ${mode === "computer" ? "компьютера" : "Игрока 2"}. У каждого по 5 карт и 2 действия за ход.`
    )
  };
};

export const advanceTurn = (state: GameState): GamePatch => {
  if (!state.deck) return state;
  const players = clonePlayers(state.players);
  const drawn = drawUpToHandSize(state.deck, players[state.activePlayerId].hand);
  const result = resolveResult(state.deck, players);
  let activePlayerId: PlayerId = state.activePlayerId === 0 ? 1 : 0;
  // Empty hands wait while the opponent finishes the remaining cards.
  if (
    state.deck.cards.length === 0 &&
    players[activePlayerId].hand.length === 0 &&
    players[activePlayerId].table.every((card) => card === null)
  )
    activePlayerId = state.activePlayerId;
  const turn = state.turn + 1;
  const drawText = drawn > 0 ? ` ${players[state.activePlayerId].name} добирает карт: ${drawn}.` : "";
  return {
    players,
    activePlayerId,
    awaitingHandoff: result.phase === "playing" && state.mode === "human" && activePlayerId !== state.activePlayerId,
    ...clearedSelection(),
    actionsLeft: ACTIONS_PER_TURN,
    turn,
    ...result,
    log: logResult(addLog(state.log, `Ход ${turn}: ${players[activePlayerId].name}.${drawText}`), result, players)
  };
};
