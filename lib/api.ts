// One fetch helper for the real backend (DEMO-04). The access token lives in memory only (never in storage);
// the refresh token is an HttpOnly cookie the browser sends by itself. A 401 triggers one refresh and one retry.

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Errors come as { statusCode, code, message } (backend docs/API-CONVENTIONS.md). */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    /** Facts the API adds to some errors, e.g. { url } for APPLY_EXTERNALLY. */
    public details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export type Realm = "main" | "staff";

// Which sign-in this browser used. Not a secret: it only picks the refresh endpoint after a page reload.
const REALM_KEY = "c141_realm";
export const getRealm = (): Realm | null =>
  typeof window === "undefined" ? null : (window.localStorage.getItem(REALM_KEY) as Realm | null);
export const setRealm = (realm: Realm | null) => {
  if (realm) window.localStorage.setItem(REALM_KEY, realm);
  else window.localStorage.removeItem(REALM_KEY);
};

// The realm of a sign-in that has started but not finished. It only becomes the real one after /auth/me works,
// so a cancelled or failed sign-in cannot break the session that is already open.
const PENDING_KEY = "c141_pending_realm";
export const setPendingRealm = (realm: Realm) => window.sessionStorage.setItem(PENDING_KEY, realm);
export const takePendingRealm = (): Realm | null => {
  const realm = window.sessionStorage.getItem(PENDING_KEY) as Realm | null;
  window.sessionStorage.removeItem(PENDING_KEY);
  return realm;
};

export const apiUrl = (path: string) => `${BASE}${path}`;

let accessToken: string | null = null;
export const clearToken = () => {
  accessToken = null;
};

let refreshing: Promise<boolean> | null = null;

/** POST /auth/refresh (or /auth/staff/refresh): a new 15-minute access token from the cookie. Shared by parallel callers. */
export function refreshToken(): Promise<boolean> {
  refreshing ??= (async () => {
    const realm = getRealm();
    if (!realm) return false;
    try {
      const res = await fetch(apiUrl(realm === "staff" ? "/auth/staff/refresh" : "/auth/refresh"), {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        accessToken = null;
        return false;
      }
      accessToken = ((await res.json()) as { accessToken: string }).accessToken;
      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** One signed request, with the single refresh-and-retry on 401. Returns the raw response. */
async function send(path: string, init: { method?: string; body?: unknown } = {}): Promise<Response> {
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  const call = () =>
    fetch(path.startsWith("http") ? path : apiUrl(path), {
      method: init.method ?? "GET",
      credentials: "include",
      headers: {
        ...(init.body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: init.body === undefined ? undefined : isForm ? (init.body as FormData) : JSON.stringify(init.body),
    });
  let res = await call();
  if (res.status === 401 && (await refreshToken())) res = await call();
  if (!res.ok) {
    const b = (await res.json().catch(() => ({}))) as { code?: string; message?: string | string[]; details?: Record<string, unknown> };
    throw new ApiError(res.status, b.code ?? "ERROR", [b.message].flat().join(" ") || res.statusText, b.details);
  }
  return res;
}

export async function api<T = void>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await send(path, init);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

/** Download a signed file link (needs the sign-in token, so a plain <a href> would fail) and save it. */
export async function saveFile(url: string, fileName: string): Promise<void> {
  const blob = await (await send(url)).blob();
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}
