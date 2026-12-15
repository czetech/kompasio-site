import type { Component } from "solid-js";
import { Match, Show, Switch, createSignal } from "solid-js";
import { authClient } from "~/lib/auth-client";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import {
  Notice,
  Panel,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "~/components/ui.tsx";

interface DeleteSectionProps {
  contactEmail: string;
}

/**
 * "Zrušiť účet" (plan §4.2): a confirmation link by e-mail; the account is
 * deleted when it is opened, in a browser where the person is signed in.
 */
const DeleteSection: Component<DeleteSectionProps> = (props) => {
  const [step, setStep] = createSignal<"idle" | "confirm" | "sent">("idle");
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string>();

  const request = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const { error } = await authClient().deleteUser({
        callbackURL: `${window.location.origin}/ucet/potvrdenie?typ=zrusenie`,
      });
      if (error) {
        setError(errorMessage(error, props.contactEmail));
        return;
      }
      setStep("sent");
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Zrušiť účet">
      <p>
        Zrušením účtu vymažeme vaše meno, e-mailovú adresu, prihlásenia a
        prepojené účty. Najprv vám pošleme e-mail s odkazom; účet zrušíme, až
        keď ho otvoríte.
      </p>
      <Show when={error()}>
        <Notice kind="error">{error()}</Notice>
      </Show>
      <Switch>
        <Match when={step() === "idle"}>
          <SecondaryButton
            onClick={() => setStep("confirm")}
            class="text-red-orange self-start"
          >
            Zrušiť účet
          </SecondaryButton>
        </Match>
        <Match when={step() === "confirm"}>
          <p class="font-medium">
            Naozaj chcete účet zrušiť? Vrátiť sa to nedá.
          </p>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
            <PrimaryButton
              type="button"
              busy={busy()}
              onClick={() => void request()}
            >
              Áno, poslať odkaz na zrušenie
            </PrimaryButton>
            <TextButton onClick={() => setStep("idle")}>
              Nie, ponechať účet
            </TextButton>
          </div>
        </Match>
        <Match when={step() === "sent"}>
          <Notice kind="info">
            Poslali sme vám e-mail s odkazom na zrušenie účtu. Otvorte ho do 24
            hodín v tomto prehliadači.
          </Notice>
        </Match>
      </Switch>
    </Panel>
  );
};

export default DeleteSection;
