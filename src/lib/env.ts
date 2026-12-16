/**
 * Where the browser finds kompasio-core (plan P16). One build serves production
 * and staging, so the API address follows the page's own host:
 *
 *   kompasio.sk                          → https://api.kompasio.sk
 *   test.kompasio.sk                     → https://api.test.kompasio.sk
 *   kompasio-site-stag.apps.czetech.net  → https://kompasio-core-stag.apps.czetech.net
 *   localhost:4321                       → http://localhost:3000
 *
 * On the cluster's apps.czetech.net the certificate covers one level of names
 * only, so the core runs beside the site there, not under "api.".
 * `PUBLIC_API_ORIGIN`, set when building, takes precedence.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** The site's deployments on the cluster, kompasio-site-<env>.apps.czetech.net. */
const CLUSTER_HOST = /^kompasio-site-([a-z0-9-]+)\.apps\.czetech\.net$/;

export const apiOriginFor = (hostname: string): string => {
  if (LOCAL_HOSTS.has(hostname)) return `http://${hostname}:3000`;
  const cluster = CLUSTER_HOST.exec(hostname);
  if (cluster) return `https://kompasio-core-${cluster[1]}.apps.czetech.net`;
  return `https://api.${hostname.replace(/^www\./, "")}`;
};

/** Origin of the API for this page, without a trailing slash. Browser only. */
export const apiOrigin = (): string => {
  const configured = import.meta.env.PUBLIC_API_ORIGIN;
  return configured
    ? configured.replace(/\/+$/, "")
    : apiOriginFor(window.location.hostname);
};
