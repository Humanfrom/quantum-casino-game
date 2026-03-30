import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

interface IGameCurrentStore {
  age: number;
  money: number;
  activity: number;
  items: string[];
  personState: "live" | "dead";
}

interface IGameGlobalStore {
  liveCount: number;
  whisdom: number;
  brave: number;
  step: number;
  gifts: string[];
}

type TPoints = {
  brave: number;
  whisdom: number;
};

type TSituation = {
  cost: number;
  yearDuration: number;
  points: TPoints;
};

export const useGame = create<IGameCurrentStore & IGameGlobalStore>()(
  immer((set) => ({
    age: 0,
    money: 0,
    activity: 1000,
    items: [],
    liveCount: 0,
    whisdom: 0,
    brave: 0,
    step: 0,
    gifts: [],
    personState: "live",
    addSituation: ({ cost, yearDuration, points }: TSituation) =>
      set((state) => {
        if (state.money < cost) {
          state.money = 0;
          state.age += yearDuration * 2;
        } else {
          state.money -= cost;
          state.age += yearDuration;
        }
        const { brave, whisdom } = points;
        state.brave += brave;
        state.whisdom += whisdom;
      }),
    setPersonState: (current: "live" | "dead") =>
      set((state) => (state.personState = current)),
  })),
);
