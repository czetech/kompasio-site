import type { Component } from "solid-js";
import GoogleLogo from "~/components/icons/GoogleLogo.tsx";

/**
 * Sign-in providers the site has a button for (plan P18, §4.7). A button is
 * shown only for providers that kompasio-core lists in
 * `GET /v1/sign-in-providers`, that is, whose credentials are configured there.
 *
 * Adding a provider: an entry here with the Slovak label, a logo following the
 * provider's brand rules, and whether sign-in works in Facebook's and
 * Instagram's in-app browsers (tested, not assumed); the core side is described
 * in kompasio-core's `src/auth/providers.ts`.
 */
export interface SignInProvider {
  /** Better Auth's provider id, as listed by the API. */
  id: string;
  /** Name in running text and on "Prepojené účty", e.g. "Google". */
  name: string;
  /** Text of the sign-in button. */
  label: string;
  logo: Component<{ class?: string }>;
  /** Whether sign-in works inside Facebook's and Instagram's browsers. */
  worksInAppBrowsers: boolean;
}

export const SIGN_IN_PROVIDERS: readonly SignInProvider[] = [
  {
    id: "google",
    name: "Google",
    label: "Pokračovať cez Google",
    logo: GoogleLogo,
    // Google refuses embedded browsers ("disallowed_useragent").
    worksInAppBrowsers: false,
  },
];

/** Providers both switched on in the API and known here, in our order. */
export const availableProviders = (enabled: readonly string[]) =>
  SIGN_IN_PROVIDERS.filter((provider) => enabled.includes(provider.id));

/** The ones that can be used in this browser. */
export const usableProviders = (
  enabled: readonly string[],
  inAppBrowser: boolean,
) =>
  availableProviders(enabled).filter(
    (provider) => !inAppBrowser || provider.worksInAppBrowsers,
  );
