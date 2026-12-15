/**
 * The link in the sign-in e-mail, `/prihlasenie#kod=…&email=…`, fills in the
 * code. An inline script on the page takes the part after `#` out of the address
 * bar before analytics can see it and leaves it in `window.kompasioSignInLink`.
 */
export interface SignInLink {
  email: string;
  code: string;
}

export const parseSignInLink = (fragment: string | undefined) => {
  if (!fragment) return undefined;
  const params = new URLSearchParams(fragment.replace(/^#/, ""));
  const code = params.get("kod")?.trim() ?? "";
  const email = params.get("email")?.trim() ?? "";
  if (!/^\d{6}$/.test(code) || !/^[^\s@]+@[^\s@]+$/.test(email)) {
    return undefined;
  }
  return { email, code } satisfies SignInLink;
};

/**
 * The page a code was requested from, kept for the link in the e-mail: it opens
 * a new tab without `next`. Valid as long as the code.
 */
const PENDING_KEY = "signInNext";
const PENDING_MS = 10 * 60 * 1000;

interface PendingNext {
  email: string;
  next: string;
  at: number;
}

export const rememberNext = (
  storage: Storage,
  email: string,
  next: string,
  now = Date.now(),
) => {
  storage.setItem(
    PENDING_KEY,
    JSON.stringify({ email: email.toLowerCase(), next, at: now }),
  );
};

/** `next` remembered for this address, if any; it is used once. */
export const takeRememberedNext = (
  storage: Storage,
  email: string,
  now = Date.now(),
): string | undefined => {
  const raw = storage.getItem(PENDING_KEY);
  if (!raw) return undefined;
  try {
    const pending = JSON.parse(raw) as Partial<PendingNext>;
    if (
      pending.email !== email.toLowerCase() ||
      typeof pending.next !== "string" ||
      typeof pending.at !== "number" ||
      now - pending.at > PENDING_MS
    ) {
      return undefined;
    }
    storage.removeItem(PENDING_KEY);
    return pending.next;
  } catch {
    storage.removeItem(PENDING_KEY);
    return undefined;
  }
};
