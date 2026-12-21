"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CountryCode } from "@/types";

/** Display choices only (theme, currency). All data comes from the API; who is signed in comes from GET /auth/me (useAuthStore). */
interface UiState {
  country: CountryCode;
  theme: "light" | "dark";
  setCountry: (country: CountryCode) => void;
  setTheme: (theme: "light" | "dark") => void;
}

export const usePlatformStore = create<UiState>()(
  persist(
    (set) => ({
      country: "LK",
      theme: "light",
      setCountry: (country) => set({ country }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: "career141-ui", version: 1 },
  ),
);
