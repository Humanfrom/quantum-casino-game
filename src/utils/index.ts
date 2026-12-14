export const getRandom = Math.random;

export const shuffle = <T>(cards: readonly T[]): T[] => {
  const result = [...cards];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(getRandom() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};
