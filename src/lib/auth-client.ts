import { createAuthClient } from "better-auth/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { apiOrigin } from "~/lib/env";

/**
 * Better Auth's browser client for the sign-in and account actions. Imported
 * only by the account pages, so other pages do not download it. Its version is
 * pinned to the one of kompasio-core; upgrade both together.
 *
 * Who is signed in comes from `GET /v1/me` in `~/stores/session`, never from
 * this client's session hooks, which would ask the API on every page.
 */
const create = () =>
  createAuthClient({
    baseURL: `${apiOrigin()}/v1/auth`,
    plugins: [emailOTPClient()],
  });

let client: ReturnType<typeof create> | undefined;

/** Browser only. */
export const authClient = () => (client ??= create());

/** The `{ code, status }` part of an error answer of Better Auth's client. */
export interface AuthError {
  code?: string | undefined;
  status?: number | undefined;
}
