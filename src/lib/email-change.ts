/**
 * The address a change was requested to, kept in this browser so that the page
 * behind the links from the e-mails (`/ucet/potvrdenie?typ=email`) can tell the
 * first step (confirmed from the old address) from the second (new address
 * verified). Both links lead to the same page.
 */
const KEY = "emailChange";
const VALID_MS = 24 * 60 * 60 * 1000;

export const rememberEmailChange = (
  storage: Storage,
  newEmail: string,
  now = Date.now(),
) => {
  storage.setItem(KEY, JSON.stringify({ to: newEmail.toLowerCase(), at: now }));
};

export const pendingEmailChange = (
  storage: Storage,
  now = Date.now(),
): string | undefined => {
  try {
    const value = JSON.parse(storage.getItem(KEY) ?? "null") as {
      to?: unknown;
      at?: unknown;
    } | null;
    if (
      typeof value?.to === "string" &&
      typeof value.at === "number" &&
      now - value.at <= VALID_MS
    ) {
      return value.to;
    }
  } catch {
    // Treated as none.
  }
  storage.removeItem(KEY);
  return undefined;
};

export const forgetEmailChange = (storage: Storage) => storage.removeItem(KEY);

export type EmailChangeStep = "done" | "confirmed" | "unknown";

/**
 * Where the change stands, from the address the API now reports for the
 * session (if any) and the address remembered here.
 */
export const emailChangeStep = (
  currentEmail: string | undefined,
  pending: string | undefined,
): EmailChangeStep => {
  if (!currentEmail || !pending) return "unknown";
  return currentEmail.toLowerCase() === pending ? "done" : "confirmed";
};
