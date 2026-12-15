import type { Component } from "solid-js";
import { For, Show, createSignal } from "solid-js";
import { Dynamic } from "solid-js/web";
import type { Me } from "~/lib/api";
import { authClient } from "~/lib/auth-client";
import {
  errorMessage,
  NETWORK_ERROR,
  providerErrorMessage,
} from "~/lib/auth-messages";
import { isInAppBrowser } from "~/lib/in-app-browser";
import type { SignInProvider } from "~/lib/sign-in-providers";
import { sessionStore } from "~/stores/session";
import { Notice, Panel, SecondaryButton } from "~/components/ui.tsx";

interface LinkedAccountsSectionProps {
  me: Me;
  /** Providers switched on in the API and known to the site. */
  providers: readonly SignInProvider[];
  /** Result of a return from the provider: `?prepojenie=<id>&error=…`. */
  linkResult: { provider: string; error?: string | undefined } | undefined;
  contactEmail: string;
}

/**
 * "Prepojené účty" (plan §4.3): connect or disconnect each provider. Always
 * possible, because the code by e-mail keeps working without any of them.
 */
const LinkedAccountsSection: Component<LinkedAccountsSectionProps> = (
  props,
) => {
  const [busy, setBusy] = createSignal<string>();
  const [message, setMessage] = createSignal<{
    kind: "success" | "error";
    text: string;
  }>();

  const nameOf = (id: string) =>
    props.providers.find((p) => p.id === id)?.name ?? id;

  const initial = () => {
    const result = props.linkResult;
    if (!result) return undefined;
    return result.error
      ? {
          kind: "error" as const,
          text: providerErrorMessage(result.error, props.contactEmail),
        }
      : {
          kind: "success" as const,
          text: `Účet ${nameOf(result.provider)} je prepojený.`,
        };
  };
  setMessage(initial());

  const inAppBrowser = isInAppBrowser(navigator.userAgent);

  const link = async (provider: SignInProvider) => {
    setBusy(provider.id);
    setMessage(undefined);
    const back = `${window.location.origin}/ucet?prepojenie=${encodeURIComponent(provider.id)}`;
    try {
      const { error } = await authClient().linkSocial({
        provider: provider.id,
        callbackURL: back,
        errorCallbackURL: back,
      });
      if (error) {
        setMessage({
          kind: "error",
          text: errorMessage(error, props.contactEmail),
        });
        setBusy(undefined);
      }
    } catch {
      setMessage({ kind: "error", text: NETWORK_ERROR });
      setBusy(undefined);
    }
  };

  const unlink = async (provider: SignInProvider) => {
    setBusy(provider.id);
    setMessage(undefined);
    try {
      // Better Auth unlinks by the id of the linked-account row.
      const listed = await authClient().listAccounts();
      const rows = (listed.data ?? []).filter(
        (row) => row.providerId === provider.id,
      );
      for (const row of rows) {
        const { error } = await authClient().unlinkAccount({
          accountId: row.id,
        });
        if (error) {
          setMessage({
            kind: "error",
            text: errorMessage(error, props.contactEmail),
          });
          return;
        }
      }
      if (listed.error) {
        setMessage({
          kind: "error",
          text: errorMessage(listed.error, props.contactEmail),
        });
        return;
      }
      await sessionStore.refresh();
      setMessage({
        kind: "success",
        text: `Účet ${provider.name} sme odpojili.`,
      });
    } catch {
      setMessage({ kind: "error", text: NETWORK_ERROR });
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <Panel title="Prepojené účty">
      <p>
        S prepojeným účtom sa prihlásite jedným ťuknutím. Kódom z e-mailu sa
        prihlásite vždy, aj keď účet odpojíte.
      </p>
      <Show when={message()}>
        {(shown) => <Notice kind={shown().kind}>{shown().text}</Notice>}
      </Show>
      <ul class="flex flex-col gap-y-3">
        <For each={props.providers}>
          {(provider) => {
            const isLinked = () =>
              props.me.linkedProviders.includes(provider.id);
            return (
              <li
                class={`flex flex-col gap-3 rounded-xl border-2 p-4 sm:flex-row
                sm:items-center sm:justify-between`}
              >
                <span class="flex items-center gap-x-3">
                  <Dynamic component={provider.logo} class="h-6 w-6 shrink-0" />
                  {isLinked()
                    ? `Účet ${provider.name} je prepojený.`
                    : `Účet ${provider.name} nie je prepojený.`}
                </span>
                <Show
                  when={isLinked()}
                  fallback={
                    <Show
                      when={!inAppBrowser || provider.worksInAppBrowsers}
                      fallback={
                        <span class="text-frontier-gray text-sm">
                          V tomto prehliadači sa prepojiť nedá.
                        </span>
                      }
                    >
                      <SecondaryButton
                        busy={busy() === provider.id}
                        onClick={() => void link(provider)}
                      >
                        Prepojiť
                      </SecondaryButton>
                    </Show>
                  }
                >
                  <SecondaryButton
                    busy={busy() === provider.id}
                    onClick={() => void unlink(provider)}
                  >
                    Odpojiť
                  </SecondaryButton>
                </Show>
              </li>
            );
          }}
        </For>
      </ul>
    </Panel>
  );
};

export default LinkedAccountsSection;
