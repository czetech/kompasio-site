import createClient from "openapi-fetch";
import type { components, paths } from "~/lib/api-types";
import { apiOrigin } from "~/lib/env";

/**
 * Typed clients for kompasio-core. The types in `api-types.ts` are generated
 * from the core's committed OpenAPI document: `npm run api:types`.
 *
 * Two clients, because the API has two CORS policies (plan §3.2): account
 * endpoints answer the site with the session cookie, public reads answer any
 * page and must be called without it.
 */

export type Me = components["schemas"]["Me"];
export type DeviceSession = components["schemas"]["DeviceSession"];

type Client = ReturnType<typeof createClient<paths>>;

let accountClient: Client | undefined;
let publicClient: Client | undefined;

/** `/v1/me…` and other calls that need the session cookie. Browser only. */
export const api = (): Client =>
  (accountClient ??= createClient<paths>({
    baseUrl: apiOrigin(),
    credentials: "include",
  }));

/** Public reads such as `/v1/sign-in-providers`, without the cookie. */
export const publicApi = (): Client =>
  (publicClient ??= createClient<paths>({
    baseUrl: apiOrigin(),
    credentials: "omit",
  }));
