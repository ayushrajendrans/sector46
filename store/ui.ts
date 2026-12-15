"use client";
import { create } from "zustand";

type Panel = "menu" | "cart" | "search" | null;

interface UIState {
  panel: Panel;
  open: (p: Exclude<Panel, null>) => void;
  close: () => void;
  toggle: (p: Exclude<Panel, null>) => void;
}

export const useUI = create<UIState>((set, get) => ({
  panel: null,
  open: (panel) => set({ panel }),
  close: () => set({ panel: null }),
  toggle: (p) => set({ panel: get().panel === p ? null : p }),
}));
