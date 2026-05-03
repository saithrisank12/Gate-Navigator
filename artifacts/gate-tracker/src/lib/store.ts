import { create } from "zustand";

interface UserState {
  userId: string | null;
  setUserId: (id: string) => void;
  clearUserId: () => void;
}

export const useUser = create<UserState>((set) => ({
  userId: localStorage.getItem("gate_tracker_user_id"),
  setUserId: (id: string) => {
    localStorage.setItem("gate_tracker_user_id", id);
    set({ userId: id });
  },
  clearUserId: () => {
    localStorage.removeItem("gate_tracker_user_id");
    set({ userId: null });
  },
}));
