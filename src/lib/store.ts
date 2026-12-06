"use client";

import { create } from "zustand";
import { deriveQuantities, type BHParams, type DerivedQuantities } from "./physics";

export type ObservatoryState = BHParams & {
  derived: DerivedQuantities;
  chatOpen: boolean;
  setMass: (mass: number) => void;
  setSpin: (spin: number) => void;
  setInclination: (inclination: number) => void;
  setChatOpen: (open: boolean) => void;
};

const DEFAULTS: BHParams = {
  mass: 10,
  spin: 0.7,
  inclination: 65,
};

export const useObservatoryStore = create<ObservatoryState>((set) => ({
  ...DEFAULTS,
  derived: deriveQuantities(DEFAULTS),
  chatOpen: false,
  setMass: (mass) =>
    set((s) => {
      const next = { mass, spin: s.spin, inclination: s.inclination };
      return { mass, derived: deriveQuantities(next) };
    }),
  setSpin: (spin) =>
    set((s) => {
      const next = { mass: s.mass, spin, inclination: s.inclination };
      return { spin, derived: deriveQuantities(next) };
    }),
  setInclination: (inclination) =>
    set((s) => {
      const next = { mass: s.mass, spin: s.spin, inclination };
      return { inclination, derived: deriveQuantities(next) };
    }),
  setChatOpen: (chatOpen) => set({ chatOpen }),
}));
