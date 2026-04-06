import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

type TPoints = {
  brave: number;
  whisdom: number;
};

type TSituation = {
  cost: number;
  yearDuration: number;
  points: TPoints;
};

export const useGame = create()(
  immer((set) => ({
    age: 0,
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
