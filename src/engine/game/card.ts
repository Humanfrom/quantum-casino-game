import {
  CARD_ICONS,
  CARD_RANKS_STR,
  CARD_VALUES,
} from "../../constants/card.constants";
import type { Rank, Suit } from "../../types/card.types";

interface ICard {
  suit: Suit;
  rank: Rank;
}

export class Card implements ICard {
  constructor(
    public suit: Suit,
    public rank: Rank,
  ) {}

  toString(): string {
    return `${CARD_RANKS_STR[this.rank]} ${CARD_ICONS[this.suit]}`;
  }

  getValue(): number {
    return CARD_VALUES[this.rank];
  }
}
