import { createRoot, createSignal } from "solid-js";
import { makePersisted, storageSync } from "@solid-primitives/storage";
import { api, type Me } from "~/lib/api";
import { apiOrigin } from "~/lib/env";

/**
 * Who is signed in, for every island and tab (plan §3.3).
 *
 * After a sign-in the browser keeps a small marker in localStorage, the first
 * name and the role, synchronised between tabs like the guide progress. The
 * header asks `GET /v1/me` only when the marker exists, so visitors without an
 * account cause no API traffic; account pages always ask. The marker only draws
 * the header; every right is decided by the API.
 */

export interface SessionMarker {
  /** First name, or "" when the account has no name yet. */
  name: string;
  role: "user" | "admin";
}

export type SessionStatus =
  /** Not asked yet. */
  | "unknown"
  | "checking"
  | "signed-in"
  | "signed-out"
  /** The API could not be reached; the marker is kept. */
  | "unreachable";

const STORAGE_KEY = "kompasioSession";

const parseMarker = (raw: string): SessionMarker | null => {
  try {
    const value = JSON.parse(raw) as Partial<SessionMarker> | null;
    if (
      value &&
      typeof value.name === "string" &&
      (value.role === "user" || value.role === "admin")
    ) {
      return { name: value.name, role: value.role };
    }
  } catch {
    // An unreadable marker counts as none.
  }
  return null;
};

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

const createSessionStore = () => {
  const [marker, setMarker] = makePersisted(
    createSignal<SessionMarker | null>(null),
    { name: STORAGE_KEY, sync: storageSync, deserialize: parseMarker },
  );
  const [me, setMe] = createSignal<Me | null>(null);
  const [status, setStatus] = createSignal<SessionStatus>("unknown");

  const signedIn = (value: Me) => {
    setMe(value);
    setMarker({ name: firstName(value.user.name), role: value.user.role });
    setStatus("signed-in");
  };

  const signedOut = () => {
    setMe(null);
    setMarker(null);
    setStatus("signed-out");
  };

  const ask = async (): Promise<SessionStatus> => {
    setStatus("checking");
    try {
      const { data, response } = await api().GET("/v1/me");
      if (data) {
        signedIn(data);
        return "signed-in";
      }
      if (response.status === 401) {
        signedOut();
        return "signed-out";
      }
    } catch {
      // Network error, handled below like an unexpected answer.
    }
    setStatus("unreachable");
    return "unreachable";
  };

  let inFlight: Promise<SessionStatus> | undefined;

  /** Asks the API who is signed in; concurrent calls share one request. */
  const refresh = (): Promise<SessionStatus> =>
    (inFlight ??= ask().finally(() => {
      inFlight = undefined;
    }));

  /** For the header: asks only when the marker says someone may be signed in. */
  const check = (): Promise<SessionStatus> => {
    if (marker()) return refresh();
    setStatus("signed-out");
    return Promise.resolve("signed-out");
  };

  /** Ends the session; false when the API could not be reached. */
  const signOut = async (): Promise<boolean> => {
    try {
      const response = await fetch(`${apiOrigin()}/v1/auth/sign-out`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      if (!response.ok && response.status !== 401) return false;
    } catch {
      return false;
    }
    signedOut();
    return true;
  };

  return { marker, me, status, refresh, check, signedIn, signedOut, signOut };
};

export const sessionStore = createRoot(createSessionStore);

/**
 * Public reads may come from the browser's cache for a minute. Admins, who
 * change events, always get them fresh, so they see their own edits at once.
 */
export const freshForEditors = (): Pick<RequestInit, "cache"> =>
  sessionStore.marker()?.role === "admin" ? { cache: "no-cache" } : {};

/** Pages that make no sense signed out; signing out there leads home. */
export const needsAccount = (pathname: string) =>
  /^\/ucet(?:\/|$)/.test(pathname) && pathname !== "/ucet/potvrdenie";
