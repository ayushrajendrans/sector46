"use client";
/** Mock auth. Phase 2: email/phone + OTP via the auth provider (Supabase/Medusa) — keep this shape. */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface User {
  name: string;
  email: string;
  phone: string;
  since: string;
}
interface AuthState {
  user: User | null;
  login: (u: User) => void;
  logout: () => void;
}
export const useAuth = create<AuthState>()(
  persist((set) => ({ user: null, login: (user) => set({ user }), logout: () => set({ user: null }) }), {
    name: "s46-auth",
    storage: createJSONStorage(() => localStorage),
  })
);
