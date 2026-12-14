import type { TableSlot } from "./player";
import { evaluatePokerHand, type HandKind, type ScoreResult } from "./scoring";

export type AttackOption = { id: string; indices: number[]; score: ScoreResult };

const requiredSize: Partial<Record<HandKind, number>> = {
  pair: 2,
  twoPair: 4,
  three: 3,
  straight: 5,
  flush: 5,
  fullHouse: 5,
  four: 4,
  straightFlush: 5,
  royalFlush: 5
};

/** An attack must use exactly the cards that form its combination, without unrelated kickers. */
export function selectedAttack(table: TableSlot[], indices: number[]): AttackOption | null {
  if (indices.length < 2 || new Set(indices).size !== indices.length) return null;
  const ordered = [...indices].sort((a, b) => a - b);
  if (ordered.some((index) => !Number.isInteger(index) || index < 0 || index >= table.length || !table[index]))
    return null;
  const cards = ordered.map((index) => table[index]!);
  if (cards.some((card) => card.isEntangled || card.cards.length !== 1)) return null;
  const score = evaluatePokerHand(cards.map((card) => card.cards[0]));
  if (requiredSize[score.kind] !== ordered.length) return null;
  return { id: ordered.join("-"), indices: ordered, score };
}

/** Five slots have at most 31 subsets, so exhaustive enumeration is small and predictable. */
export function findAttacks(table: TableSlot[]): AttackOption[] {
  const attacks: AttackOption[] = [];
  for (let mask = 1; mask < 1 << table.length; mask++) {
    const indices = table.flatMap((_, index) => (mask & (1 << index) ? [index] : []));
    const attack = selectedAttack(table, indices);
    if (attack) attacks.push(attack);
  }
  return attacks.sort(
    (a, b) => b.score.points - a.score.points || a.indices.length - b.indices.length || a.id.localeCompare(b.id)
  );
}
