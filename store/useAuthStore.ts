"use client";

import { create } from "zustand";
import { api, ApiError, apiUrl, clearToken, getRealm, refreshToken, setPendingRealm, setRealm, takePendingRealm } from "@/lib/api";

/** GET /auth/me */
export interface AuthUser {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string | null;
  kind: "CANDIDATE" | "CLIENT" | "STAFF";
  realm: "main" | "staff";
  roles: string[];
  consentRequired: boolean;
  /** Photo from Google or LinkedIn (https only). Display only: the API stores no photo. */
  photoUrl?: string | null;
  /** The companies a client belongs to (empty until the company is set up). */
  companies?: { role: string; permissions: string[]; company: { id: string; name: string; slug: string } }[];
}

export type Area = "candidate" | "employer" | "admin";

export const areaOf = (u: AuthUser): Area => (u.realm === "staff" ? "admin" : u.kind === "CLIENT" ? "employer" : "candidate");

interface AuthState {
  ready: boolean;
  user: AuthUser | null;
  /** The sign-in worked but the API refused the account (for example it was deleted). */
  refused: boolean;
  load: () => Promise<void>;
  signOut: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
}

/** Forget this browser's sign-in (the cookie is cleared by the backend on logout). */
function forget() {
  clearToken();
  setRealm(null);
  useAuthStore.setState({ user: null, refused: false });
}

export const useAuthStore = create<AuthState>((set) => ({
  ready: false,
  user: null,
  refused: false,
  // After a page load or the return from /auth/callback: the cookie gives a token, the token gives the user.
  load: async () => {
    let user: AuthUser | null = null;
    let refused = false;
    // A sign-in that just came back is tried first; if it failed, the session that was open before still counts.
    const previous = getRealm();
    for (const realm of new Set([takePendingRealm(), previous])) {
      if (!realm) continue;
      setRealm(realm);
      if (await refreshToken()) {
        user = await api<AuthUser>("/auth/me").catch((e) => {
          refused = refused || (e instanceof ApiError && e.status === 401);
          return null;
        });
      }
      if (user) break;
    }
    if (!user) {
      clearToken();
      setRealm(null);
    }
    set({ user, ready: true, refused: !user && refused });
  },
  signOut: async () => {
    try {
      await api(getRealm() === "staff" ? "/auth/staff/logout" : "/auth/logout", { method: "POST" });
    } catch (e) {
      // 401 means there was no session left to end; anything else means the cookie may still be alive.
      if (!(e instanceof ApiError && e.status === 401)) throw e;
    }
    forget();
  },
  signOutEverywhere: async () => {
    await api("/auth/logout-all", { method: "POST" });
    forget();
  },
}));

/** Sends the browser to the backend sign-in; the backend brings it back to returnTo. Sign-up is the form in AuthPage. */
export type Idp = "google" | "linkedin";
export function startSignIn(area: Area, returnTo?: string, idp?: Idp) {
  const staff = area === "admin";
  setPendingRealm(staff ? "staff" : "main");
  const query = new URLSearchParams({ returnTo: returnTo ?? `/${area}` });
  if (area === "employer") query.set("as", "client");
  if (idp && !staff) query.set("idp", idp); // the API sends the browser straight to Google or LinkedIn
  window.location.href = apiUrl(`${staff ? "/auth/staff/login" : "/auth/login"}?${query}`);
}
