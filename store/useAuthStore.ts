"use client";

import { create } from "zustand";
import { api, apiUrl, clearToken, getRealm, refreshToken, setRealm } from "@/lib/api";
import { usePlatformStore } from "@/store/usePlatformStore";

/** GET /auth/me */
export interface AuthUser {
  id: string;
  email: string;
  fullName: string | null;
  kind: "CANDIDATE" | "CLIENT" | "STAFF";
  realm: "main" | "staff";
  roles: string[];
  consentRequired: boolean;
}

export type Area = "candidate" | "employer" | "admin";

export const areaOf = (u: AuthUser): Area => (u.realm === "staff" ? "admin" : u.kind === "CLIENT" ? "employer" : "candidate");

/**
 * The areas still read the mock data until DEMO-10, so a real user is shown on the first mock
 * candidate / company. The role and the sign-in are real; the data on screen is not yet.
 */
function showArea(user: AuthUser | null) {
  const s = usePlatformStore.getState();
  if (!user) return s.setSession({ role: "guest" });
  const area = areaOf(user);
  if (area === "candidate") s.setSession({ role: "candidate", candidateId: s.candidates[0]?.id });
  else if (area === "employer") s.setSession({ role: "employer", companyId: s.companies[0]?.id, employerMemberId: s.companies[0]?.team[0]?.id });
  else s.setSession({ role: "admin", adminId: "adm-1", adminTwoFactorPassed: true }); // staff two-step is enforced by Keycloak
}

interface AuthState {
  ready: boolean;
  user: AuthUser | null;
  load: () => Promise<void>;
  signOut: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
}

/** Forget this browser's sign-in (the cookie is cleared by the backend on logout). */
function forget() {
  clearToken();
  setRealm(null);
  showArea(null);
  useAuthStore.setState({ user: null });
}

export const useAuthStore = create<AuthState>((set) => ({
  ready: false,
  user: null,
  // After a page load or the return from /auth/callback: the cookie gives a token, the token gives the user.
  load: async () => {
    let user: AuthUser | null = null;
    if (getRealm() && (await refreshToken())) {
      user = await api<AuthUser>("/auth/me").catch(() => null);
    }
    if (!user) {
      clearToken();
      setRealm(null);
    }
    showArea(user);
    set({ user, ready: true });
  },
  signOut: async () => {
    await api(getRealm() === "staff" ? "/auth/staff/logout" : "/auth/logout", { method: "POST" }).catch(() => undefined);
    forget();
  },
  signOutEverywhere: async () => {
    await api("/auth/logout-all", { method: "POST" });
    forget();
  },
}));

/** Sends the browser to the backend sign-in; the backend brings it back to returnTo. Sign-up is the form in AuthPage. */
export function startSignIn(area: Area, returnTo?: string) {
  const staff = area === "admin";
  setRealm(staff ? "staff" : "main");
  const query = new URLSearchParams({ returnTo: returnTo ?? `/${area}` });
  if (area === "employer") query.set("as", "client");
  window.location.href = apiUrl(`${staff ? "/auth/staff/login" : "/auth/login"}?${query}`);
}
