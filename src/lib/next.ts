/**
 * Where to continue after signing in (plan §3.2): a page of the site, or the
 * admin pages on the API host. Anything else, and the sign-in pages themselves,
 * give `fallback`, so a link cannot send a person elsewhere after sign-in.
 */
export const safeNext = (
  raw: string | null | undefined,
  options: { siteOrigin: string; apiOrigin: string; fallback: string },
): string => {
  const { siteOrigin, apiOrigin, fallback } = options;
  if (!raw) return fallback;
  let url: URL;
  try {
    url = new URL(raw, siteOrigin);
  } catch {
    return fallback;
  }
  if (url.origin === siteOrigin) {
    if (/^\/(?:prihlasenie|registracia)(?:\/|$)/.test(url.pathname)) {
      return fallback;
    }
    return url.pathname + url.search + url.hash;
  }
  if (
    url.origin === apiOrigin &&
    (url.pathname === "/admin" || url.pathname.startsWith("/admin/"))
  ) {
    return url.href;
  }
  return fallback;
};

/** Address of the sign-in page that returns to `here` afterwards. */
export const signInPath = (here: string, page = "/prihlasenie"): string =>
  here === "/" || /^\/(?:prihlasenie|registracia)(?:[/?#]|$)/.test(here)
    ? page
    : `${page}?next=${encodeURIComponent(here)}`;
