/**
 * Where the browser finds kompasio-core (plan P16). One build serves production
 * and staging, so the API address follows the page's own host:
 *
 *   kompasio.sk       → https://api.kompasio.sk
 *   test.kompasio.sk  → https://api.test.kompasio.sk
 *   localhost:4321    → http://localhost:3000
 *
 * `PUBLIC_API_ORIGIN`, set when building, takes precedence.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export const apiOriginFor = (hostname: string): string =>
  LOCAL_HOSTS.has(hostname)
    ? `http://${hostname}:3000`
    : `https://api.${hostname.replace(/^www\./, "")}`;

/** Origin of the API for this page, without a trailing slash. Browser only. */
export const apiOrigin = (): string => {
  const configured = import.meta.env.PUBLIC_API_ORIGIN;
  return configured
    ? configured.replace(/\/+$/, "")
    : apiOriginFor(window.location.hostname);
};
