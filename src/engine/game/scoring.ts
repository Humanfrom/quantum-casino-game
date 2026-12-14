import type { Card } from "./card";
import { MAX_COMBINATION_POINTS } from "./rules";

export type HandKind =
  | "empty"
  | "highCard"
  | "pair"
  | "twoPair"
  | "three"
  | "straight"
  | "flush"
  | "fullHouse"
  | "four"
  | "straightFlush"
  | "royalFlush";

export type ScoreResult = {
  kind: HandKind;
  label: string;
  points: number;
  details: string;
  cardsUsed: number;
};

const capScore = (points: number) => Math.min(points, MAX_COMBINATION_POINTS);

const getStraightHigh = (values: number[]): number | null => {
  const uniqueValues = new Set(values);

  if (uniqueValues.has(14)) {
    uniqueValues.add(1);
  }

  const sorted = [...uniqueValues].sort((a, b) => a - b);
  let runLength = 1;
  let bestHigh: number | null = null;

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) {
      runLength += 1;
    } else {
      runLength = 1;
    }

    if (runLength >= 5) {
      bestHigh = sorted[i];
    }
  }

  return bestHigh;
};

const getValueGroups = (cards: Card[]) => {
  const counts = new Map<number, number>();

  for (const card of cards) {
    const value = card.getValue();
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return [...counts.entries()].sort(([valueA, countA], [valueB, countB]) => {
    if (countA !== countB) {
      return countB - countA;
    }

    return valueB - valueA;
  });
};

export const evaluatePokerHand = (cards: Card[]): ScoreResult => {
  if (!cards.length) {
    return {
      kind: "empty",
      label: "Пустой стол",
      points: 0,
      details: "Нет открытых карт",
      cardsUsed: 0
    };
  }

  const values = cards.map((card) => card.getValue());
  const groups = getValueGroups(cards);
  const pairCount = groups.filter(([, count]) => count === 2).length;
  const hasThree = groups.some(([, count]) => count === 3);
  const hasFour = groups.some(([, count]) => count === 4);
  const hasFullHouse = hasThree && pairCount > 0;
  const hasFlush = cards.length >= 5 && new Set(cards.map((card) => card.suit)).size === 1;
  const straightHigh = cards.length >= 5 ? getStraightHigh(values) : null;
  const highCard = Math.max(...values);

  if (hasFlush && straightHigh === 14) {
    return {
      kind: "royalFlush",
      label: "Роял-флэш",
      points: MAX_COMBINATION_POINTS,
      details: "Высшая стоимость атаки",
      cardsUsed: cards.length
    };
  }

  if (hasFlush && straightHigh) {
    return {
      kind: "straightFlush",
      label: "Стрит-флэш",
      points: MAX_COMBINATION_POINTS,
      details: `Старшая карта: ${straightHigh}`,
      cardsUsed: cards.length
    };
  }

  if (hasFour) {
    return {
      kind: "four",
      label: "Каре",
      points: capScore(17),
      details: "Четыре карты одного ранга",
      cardsUsed: cards.length
    };
  }

  if (hasFullHouse) {
    return {
      kind: "fullHouse",
      label: "Фулл-хаус",
      points: capScore(13),
      details: "Тройка и пара",
      cardsUsed: cards.length
    };
  }

  if (hasFlush) {
    return {
      kind: "flush",
      label: "Флэш",
      points: capScore(10),
      details: "Пять карт одной масти",
      cardsUsed: cards.length
    };
  }

  if (straightHigh) {
    return {
      kind: "straight",
      label: "Стрит",
      points: capScore(9),
      details: `Старшая карта: ${straightHigh}`,
      cardsUsed: cards.length
    };
  }

  if (hasThree) {
    return {
      kind: "three",
      label: "Тройка",
      points: capScore(7),
      details: "Три карты одного ранга",
      cardsUsed: cards.length
    };
  }

  if (pairCount >= 2) {
    return {
      kind: "twoPair",
      label: "Две пары",
      points: capScore(5),
      details: "Два совпадения рангов",
      cardsUsed: cards.length
    };
  }

  if (pairCount === 1) {
    return {
      kind: "pair",
      label: "Пара",
      points: capScore(3),
      details: "Две карты одного ранга",
      cardsUsed: cards.length
    };
  }

  return {
    kind: "highCard",
    label: "Старшая карта",
    points: capScore(1),
    details: `Значение: ${highCard}`,
    cardsUsed: cards.length
  };
};
