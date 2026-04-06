export const getRandom = Math.random;

export const shuffle = <T>(cards: T[]): T[] => {
  const newCards: Record<string, T> = {};
  for (let i = 0; i < cards.length; i++) {
    const key = `${Math.floor(getRandom() * 1000)}${i}`;
    newCards[key] = cards[i];
  }
  return Object.values(newCards) as T[];
};
