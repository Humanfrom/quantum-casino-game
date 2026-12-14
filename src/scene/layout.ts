import { CARD_ICONS, CARD_RANKS_STR } from "../constants/card.constants";
import { findAttacks } from "../engine/game/attacks";
import type { PlayerId } from "../engine/game/player";
import type { QuantumCard } from "../engine/game/quantum-card";
import type { GameStore } from "../stores/game";

export const CARD_WIDTH = 1.28;
export const CARD_HEIGHT = 1.84;
export const DECK_POSITION = { x: -6.45, y: 0.26, z: -0.15 };
export const DISCARD_POSITION = { x: 6.45, y: 0.14, z: 0.15 };

export type Point3 = { x: number; y: number; z: number };
export type CardPickTarget = { kind: "hand" | "slot"; playerId: PlayerId; index: number };
export type PickTarget = CardPickTarget | { kind: "deck"; playerId?: never; index?: never };
export type CardPlacement = {
  card: QuantumCard;
  playerId: PlayerId;
  index: number;
  zone: "hand" | "table" | "discard";
  position: Point3;
  angle: number;
  scale: number;
  faceDown: boolean;
  interactive: boolean;
  selected: boolean;
  attackReady?: boolean;
  label: string;
};

export const viewPlayer = (state: GameStore): PlayerId => (state.mode === "computer" ? 0 : state.activePlayerId);
export const canHumanAct = (state: GameStore): boolean =>
  state.phase === "playing" &&
  !state.awaitingHandoff &&
  !state.players[state.activePlayerId].isComputer &&
  state.actionsLeft > 0;

export const slotPosition = (playerId: PlayerId, index: number, viewer: PlayerId): Point3 => ({
  x: (index - 2) * 1.53,
  y: 0.09,
  z: playerId === viewer ? 1.28 : -1.38
});

export const describeCard = (card: QuantumCard): string =>
  card.isEntangled
    ? `Квантовая карта: ${card.cards.map((candidate, index) => `${CARD_RANKS_STR[candidate.rank]}${CARD_ICONS[candidate.suit]} ${Math.round((card.getProbabilities()[index] ?? 0) * 100)}%`).join(", ")}`
    : `${CARD_RANKS_STR[card.cards[0].rank]}${CARD_ICONS[card.cards[0].suit]}`;

export const buildCardLayout = (state: GameStore): CardPlacement[] => {
  const viewer = viewPlayer(state);
  const canAct = canHumanAct(state);
  const placements: CardPlacement[] = [];

  for (const player of state.players) {
    const own = player.id === viewer;
    const faceDown = !own || state.awaitingHandoff;
    const attackIndices = new Set(findAttacks(player.table).flatMap((attack) => attack.indices));
    player.hand.forEach((card, index) => {
      const centered = index - (player.hand.length - 1) / 2;
      placements.push({
        card,
        playerId: player.id,
        index,
        zone: "hand",
        position: {
          x: centered * (own ? 1.48 : 0.61),
          y: 0.26 + index * 0.012,
          z: own ? 4.05 : -4.15
        },
        angle: 0,
        scale: own ? 1.04 : 0.67,
        faceDown,
        interactive: canAct && player.id === state.activePlayerId,
        selected: canAct && player.id === state.activePlayerId && state.selectedHandIndices.includes(index),
        label: faceDown ? `Карта ${index + 1} — скрыта` : `Карта ${index + 1}: ${describeCard(card)}`
      });
    });
    player.table.forEach((card, index) => {
      if (!card) return;
      placements.push({
        card,
        playerId: player.id,
        index,
        zone: "table",
        position: slotPosition(player.id, index, viewer),
        angle: 0,
        scale: 1,
        faceDown: false,
        selected: canAct && player.id === state.activePlayerId && state.selectedTableIndices.includes(index),
        attackReady: own && attackIndices.has(index),
        interactive: canAct && player.id === state.activePlayerId,
        label: `Поле ${index + 1} — ${player.name}: ${describeCard(card)}${attackIndices.has(index) ? ", доступна комбинация для атаки" : ""}`
      });
    });
  }

  state.discard.slice(0, 3).forEach((card, index) =>
    placements.push({
      card,
      playerId: viewer,
      index,
      zone: "discard",
      position: { ...DISCARD_POSITION, y: DISCARD_POSITION.y + (2 - index) * 0.025 },
      angle: 0,
      scale: 0.82,
      faceDown: card.isEntangled,
      interactive: false,
      selected: false,
      label: "Сброс"
    })
  );

  return placements;
};
