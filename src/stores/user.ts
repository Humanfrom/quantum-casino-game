import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

interface IUserStore {
  id: string;
  username: string;
  points: number;
  addPoints: (count: number) => void;
}

export const useUsers = create<IUserStore>()(
  immer((set) => ({
    id: "",
    username: "",
    points: 0,
    addPoints: (count: number) =>
      set((state) => ({ ...state, points: state.points + count })),
  })),
);
