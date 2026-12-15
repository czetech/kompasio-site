import type { Component } from "solid-js";
import { For, Show, createSignal } from "solid-js";
import { Dynamic } from "solid-js/web";
import { authClient } from "~/lib/auth-client";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import type { SignInProvider } from "~/lib/sign-in-providers";
import { Notice } from "~/components/ui.tsx";

interface ProviderButtonsProps {
  providers: readonly SignInProvider[];
  /** Where to land after the provider, `/prihlasenie/dokoncenie?…`. */
  callbackPath: string;
  contactEmail: string;
}

/**
 * "Pokračovať cez Google" and later other providers (plan §5.3 of the overview).
 * The API answers with the provider's address and Better Auth's client goes
 * there; the provider returns to the API, which continues to `callbackPath`.
 */
const ProviderButtons: Component<ProviderButtonsProps> = (props) => {
  const [busy, setBusy] = createSignal<string>();
  const [error, setError] = createSignal<string>();

  const signIn = async (provider: SignInProvider) => {
    setBusy(provider.id);
    setError(undefined);
    const back = `${window.location.origin}${props.callbackPath}`;
    try {
      const { error } = await authClient().signIn.social({
        provider: provider.id,
        callbackURL: back,
        errorCallbackURL: back,
      });
      // Without an error the browser is already on its way to the provider.
      if (error) {
        setError(errorMessage(error, props.contactEmail));
        setBusy(undefined);
      }
    } catch {
      setError(NETWORK_ERROR);
      setBusy(undefined);
    }
  };

  return (
    <div class="flex flex-col gap-y-3">
      <For each={props.providers}>
        {(provider) => (
          <button
            type="button"
            onClick={() => void signIn(provider)}
            disabled={busy() !== undefined}
            aria-busy={busy() === provider.id ? true : undefined}
            class={`text-space-blue hover:bg-shuttle-white-dark
            border-frontier-gray bg-shuttle-white
            focus-visible:outline-vibrant-blue inline-flex min-h-12 items-center
            justify-center gap-x-3 rounded-full border-2 px-6 py-2 font-medium
            focus-visible:outline-2 focus-visible:outline-offset-2
            disabled:opacity-60`}
          >
            <Dynamic component={provider.logo} class="h-5 w-5" />
            {provider.label}
          </button>
        )}
      </For>
      <Show when={error()}>
        <Notice kind="error">{error()}</Notice>
      </Show>
    </div>
  );
};

export default ProviderButtons;
