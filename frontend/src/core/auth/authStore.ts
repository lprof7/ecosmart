import { create } from "zustand";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "@/core/firebase/firebase";
import { api } from "@/core/api/client";

export interface SessionProfile {
  uid: string;
  role: "admin" | "producer";
  producerId: string | null;
  name: string;
  email: string;
  locale: "ar" | "fr" | "en";
  status: string;
  producer: {
    id: string;
    companyName: string;
    logo: { url: string; fileId: string } | null;
    status: string;
  } | null;
  subscription: {
    plan: string;
    status: "active" | "past_due" | "suspended";
    monthlyPriceDzd: number;
    currentPeriodEnd: string;
  } | null;
}

interface AuthState {
  profile: SessionProfile | null;
  loading: boolean;
  initialized: boolean;
  init: () => void;
  login: (email: string, password: string) => Promise<SessionProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<SessionProfile | null>;
}

let unsubscribeAuth: (() => void) | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  profile: null,
  loading: true,
  initialized: false,

  init: () => {
    if (get().initialized) return;
    set({ initialized: true, loading: true });
    unsubscribeAuth?.();
    unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        set({ profile: null, loading: false });
        return;
      }
      try {
        const profile = await api.get<SessionProfile>("/me");
        set({ profile, loading: false });
      } catch {
        set({ profile: null, loading: false });
      }
    });
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
      await signInWithEmailAndPassword(auth, email, password);
      const profile = await api.get<SessionProfile>("/me");
      set({ profile, loading: false });
      return profile;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  logout: async () => {
    await signOut(auth);
    set({ profile: null, loading: false });
  },

  refreshProfile: async () => {
    if (!auth.currentUser) return null;
    const profile = await api.get<SessionProfile>("/me");
    set({ profile });
    return profile;
  }
}));
