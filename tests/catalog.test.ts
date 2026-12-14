import { beforeEach, describe, expect, it } from "vitest";
import { Card } from "../src/engine/game/card";
import { Deck } from "../src/engine/game/deck";
import { QuantumCard } from "../src/engine/game/quantum-card";
import type { Players } from "../src/engine/game/player";
import { State } from "../src/engine/math/state";
import { buildCatalog, knownGroups, observedHand, observerId } from "../src/engine/science/catalog";
import { gameStore } from "../src/stores/game";

const game = () => gameStore.getState();
const classical = (suit: Card["suit"], rank: Card["rank"]) => new QuantumCard([new Card(suit, rank)]);
const group = (candidates: Card[]) => {
  const state = new State(candidates.length);
  return candidates.map((_, index) => new QuantumCard(candidates, true, state, index));
};

const fixture = () => {
  const own = classical("Hearts", "Ace");
  const hidden = classical("Clubs", "King");
  const deck = classical("Spades", "Queen");
  const hiddenGroup = group([new Card("Diamonds", "Two"), new Card("Hearts", "Three")]);
  const players: Players = [
    { ...game().players[0], hand: [own], table: [null, null, null, null, null] },
    { ...game().players[1], hand: [hidden, hiddenGroup[0]], table: [null, null, null, null, null] }
  ];
  gameStore.setState({ players, deck: new Deck({ cards: [deck, hiddenGroup[1]] }), discard: [] });
  return { own, hidden, deck, hiddenGroup };
};

beforeEach(() => game().startGame("computer"));

describe("scientific catalog privacy", () => {
  it("always lists exactly the 52 distinct classical states", () => {
    const catalog = buildCatalog(game());
    expect(catalog).toHaveLength(52);
    expect(new Set(catalog.map((entry) => entry.key)).size).toBe(52);
    expect(new Set(catalog.map((entry) => entry.label)).size).toBe(52);
  });

  it("does not reveal hidden opponent cards or unobserved deck cards", () => {
    fixture();
    const catalog = buildCatalog(game());
    expect(catalog.find((entry) => entry.key === "Hearts-Ace")?.status).toBe("owned");
    for (const key of ["Clubs-King", "Spades-Queen", "Diamonds-Two", "Hearts-Three"]) {
      expect(catalog.find((entry) => entry.key === key)).toMatchObject({ status: "unknown", group: null });
    }
    expect(knownGroups(game())).toEqual([]);
    expect(Object.keys(catalog[0]).sort()).toEqual(["group", "key", "label", "rank", "status", "suit"]);
  });

  it("unlocks a shared group only while one of its active carriers is in the observer's hand", () => {
    const { hiddenGroup } = fixture();
    const [first, second] = hiddenGroup;
    const players: Players = [
      { ...game().players[0], hand: [first] },
      { ...game().players[1], hand: [second] }
    ];
    gameStore.setState({ players, deck: new Deck({ cards: [] }) });
    const groups = knownGroups(game());
    expect(groups).toHaveLength(1);
    expect(groups[0].anchor).toBe(first);
    expect(groups[0].members).toEqual([first, second]);
    expect([...groups[0].owned]).toEqual([first.id]);
    expect(
      buildCatalog(game())
        .filter((entry) => entry.group === groups[0].id)
        .map((entry) => entry.status)
    ).toEqual(["linked", "linked"]);

    game().discardCard(0);
    expect(knownGroups(game())).toEqual([]);
    expect(buildCatalog(game()).filter((entry) => entry.group !== null)).toEqual([]);
  });

  it("deduplicates multiple owned members of the same shared state", () => {
    const { hiddenGroup } = fixture();
    gameStore.setState({
      players: [
        { ...game().players[0], hand: hiddenGroup },
        { ...game().players[1], hand: [] }
      ],
      deck: new Deck({ cards: [] })
    });
    expect(knownGroups(game())).toHaveLength(1);
    expect(knownGroups(game())[0].members).toHaveLength(2);
    expect(knownGroups(game())[0].owned.size).toBe(2);
  });

  it("shows measured public cards without unlocking unrelated hidden groups", () => {
    const { hiddenGroup } = fixture();
    const exposed = classical("Spades", "Four");
    const discarded = classical("Clubs", "Five");
    gameStore.setState({
      players: [game().players[0], { ...game().players[1], table: [exposed, null, null, null, null] }],
      discard: [discarded, hiddenGroup[1]],
      deck: new Deck({ cards: [] })
    });
    const catalog = buildCatalog(game());
    expect(catalog.find((entry) => entry.key === "Spades-Four")?.status).toBe("public");
    expect(catalog.find((entry) => entry.key === "Clubs-Five")?.status).toBe("public");
    expect(catalog.find((entry) => entry.key === "Diamonds-Two")?.status).toBe("unknown");
    expect(knownGroups(game())).toEqual([]);
  });

  it("keeps the human observer during the computer's turn", () => {
    const { own } = fixture();
    gameStore.setState({
      players: [
        {
          ...game().players[0],
          hand: [
            own,
            classical("Spades", "Two"),
            classical("Spades", "Three"),
            classical("Spades", "Four"),
            classical("Spades", "Five")
          ]
        },
        game().players[1]
      ]
    });
    game().endTurn();
    expect(game().activePlayerId).toBe(1);
    expect(observerId(game())).toBe(0);
    expect(observedHand(game())).toContain(own);
    expect(knownGroups(game())).toEqual([]);
    expect(buildCatalog(game()).find((entry) => entry.key === "Clubs-King")?.status).toBe("unknown");
  });

  it("hides every private classification during human handoff and switches observer only after confirmation", () => {
    game().startGame("human");
    fixture();
    game().endTurn();
    expect(game().awaitingHandoff).toBe(true);
    expect(observedHand(game())).toEqual([]);
    expect(knownGroups(game())).toEqual([]);
    expect(buildCatalog(game()).every((entry) => entry.status === "unknown" && entry.group === null)).toBe(true);
    game().confirmHandoff();
    expect(observerId(game())).toBe(1);
    const catalog = buildCatalog(game());
    expect(catalog.find((entry) => entry.key === "Clubs-King")?.status).toBe("owned");
    expect(catalog.find((entry) => entry.key === "Hearts-Ace")?.status).toBe("unknown");
    expect(knownGroups(game())).toHaveLength(1);
  });
});
