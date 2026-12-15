import type { Component } from "solid-js";
import { Match, Switch, createSignal, onMount } from "solid-js";
import { NETWORK_ERROR, providerErrorMessage } from "~/lib/auth-messages";
import { apiOrigin } from "~/lib/env";
import { safeNext } from "~/lib/next";
import { sessionStore } from "~/stores/session";
import NameForm from "./NameForm.tsx";
import { Loading, Notice, PrimaryButton } from "~/components/ui.tsx";

interface SignInCompleteProps {
  contactEmail: string;
}

type State =
  | { kind: "checking" }
  | { kind: "name" }
  | { kind: "failed"; message: string }
  | { kind: "unreachable" };

/**
 * Landing after a sign-in provider (plan §4.3): reads the session, keeps the
 * marker and continues to `next`; explains a failed provider sign-in.
 */
const SignInComplete: Component<SignInCompleteProps> = (props) => {
  const [state, setState] = createSignal<State>({ kind: "checking" });
  const [next, setNext] = createSignal("/ucet");

  const retryHref = () =>
    next() === "/ucet"
      ? "/prihlasenie"
      : `/prihlasenie?next=${encodeURIComponent(next())}`;

  const finish = () => window.location.replace(next());

  const check = async () => {
    setState({ kind: "checking" });
    const status = await sessionStore.refresh();
    if (status === "signed-in") {
      if (sessionStore.me()?.user.name) finish();
      else setState({ kind: "name" });
    } else if (status === "unreachable") {
      setState({ kind: "unreachable" });
    } else {
      setState({
        kind: "failed",
        message: providerErrorMessage("", props.contactEmail),
      });
    }
  };

  onMount(() => {
    const params = new URLSearchParams(window.location.search);
    setNext(
      safeNext(params.get("next"), {
        siteOrigin: window.location.origin,
        apiOrigin: apiOrigin(),
        fallback: "/ucet",
      }),
    );
    const error = params.get("error");
    if (error) {
      setState({
        kind: "failed",
        message: providerErrorMessage(error, props.contactEmail),
      });
      return;
    }
    void check();
  });

  return (
    <div class="mx-auto flex w-full max-w-md flex-col gap-y-6 px-6 pb-16">
      <Switch>
        <Match when={state().kind === "checking"}>
          <Loading />
        </Match>
        <Match when={state().kind === "name"}>
          <NameForm contactEmail={props.contactEmail} onDone={finish} />
        </Match>
        <Match when={state().kind === "unreachable"}>
          <Notice kind="error">{NETWORK_ERROR}</Notice>
          <PrimaryButton type="button" onClick={() => void check()}>
            Skúsiť znova
          </PrimaryButton>
        </Match>
        <Match when={state().kind === "failed"}>
          <Notice kind="error">
            {(state() as { message: string }).message}
          </Notice>
          <a
            href={retryHref()}
            class={`bg-vibrant-blue text-shuttle-white
              hover:bg-vibrant-blue-dark inline-flex min-h-12 items-center
              justify-center rounded-full px-6 py-2 font-medium`}
          >
            Späť na prihlásenie
          </a>
        </Match>
      </Switch>
    </div>
  );
};

export default SignInComplete;
