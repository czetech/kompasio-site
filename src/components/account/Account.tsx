import type { Component } from "solid-js";
import { Match, Show, Switch, createSignal, onMount } from "solid-js";
import { publicApi } from "~/lib/api";
import { NETWORK_ERROR } from "~/lib/auth-messages";
import { signInPath } from "~/lib/next";
import {
  availableProviders,
  type SignInProvider,
} from "~/lib/sign-in-providers";
import { sessionStore } from "~/stores/session";
import DataSection from "./DataSection.tsx";
import DeleteSection from "./DeleteSection.tsx";
import DevicesSection from "./DevicesSection.tsx";
import EmailSection from "./EmailSection.tsx";
import LinkedAccountsSection from "./LinkedAccountsSection.tsx";
import ProfileSection from "./ProfileSection.tsx";
import {
  Loading,
  Notice,
  PrimaryButton,
  SecondaryButton,
} from "~/components/ui.tsx";

interface AccountProps {
  contactEmail: string;
}

/** `/ucet`, the account settings (plan §4.3). */
const Account: Component<AccountProps> = (props) => {
  const [state, setState] = createSignal<"checking" | "ready" | "unreachable">(
    "checking",
  );
  const [providers, setProviders] = createSignal<readonly SignInProvider[]>([]);
  const [linkResult, setLinkResult] = createSignal<{
    provider: string;
    error?: string | undefined;
  }>();
  const [signOutFailed, setSignOutFailed] = createSignal(false);

  const load = async () => {
    setState("checking");
    const status = await sessionStore.refresh();
    if (status === "signed-out") {
      window.location.replace(signInPath("/ucet"));
      return;
    }
    setState(status === "signed-in" ? "ready" : "unreachable");
  };

  const signOut = async () => {
    setSignOutFailed(false);
    if (await sessionStore.signOut()) window.location.assign("/");
    else setSignOutFailed(true);
  };

  onMount(() => {
    // The return from a provider after "Prepojiť".
    const params = new URLSearchParams(window.location.search);
    const linked = params.get("prepojenie");
    if (linked) {
      setLinkResult({
        provider: linked,
        error: params.get("error") ?? undefined,
      });
      window.history.replaceState(window.history.state, "", "/ucet");
    }
    void load();
    publicApi()
      .GET("/v1/sign-in-providers")
      .then(({ data }) =>
        setProviders(availableProviders(data?.providers ?? [])),
      )
      .catch(() => {
        // No list, no "Prepojené účty"; everything else works.
      });
  });

  return (
    <div class="mx-auto flex w-full max-w-2xl flex-col gap-y-8 px-6 pb-16">
      <Switch>
        <Match when={state() === "checking" && !sessionStore.me()}>
          <Loading />
        </Match>
        <Match when={state() === "unreachable"}>
          <Notice kind="error">{NETWORK_ERROR}</Notice>
          <PrimaryButton
            type="button"
            onClick={() => void load()}
            class="self-start"
          >
            Skúsiť znova
          </PrimaryButton>
        </Match>
        <Match when={sessionStore.me()}>
          {(me) => (
            <>
              <ProfileSection me={me()} contactEmail={props.contactEmail} />
              <EmailSection me={me()} contactEmail={props.contactEmail} />
              <Show when={providers().length > 0}>
                <LinkedAccountsSection
                  me={me()}
                  providers={providers()}
                  linkResult={linkResult()}
                  contactEmail={props.contactEmail}
                />
              </Show>
              <DevicesSection contactEmail={props.contactEmail} />
              <DataSection contactEmail={props.contactEmail} />
              <DeleteSection contactEmail={props.contactEmail} />
              <div class="flex flex-col items-start gap-y-2">
                <SecondaryButton onClick={() => void signOut()}>
                  Odhlásiť sa
                </SecondaryButton>
                <Show when={signOutFailed()}>
                  <Notice kind="error">{NETWORK_ERROR}</Notice>
                </Show>
              </div>
            </>
          )}
        </Match>
      </Switch>
    </div>
  );
};

export default Account;
