import type { Component } from "solid-js";
import { Show, createSignal } from "solid-js";
import type { Me } from "~/lib/api";
import { authClient } from "~/lib/auth-client";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import { rememberEmailChange } from "~/lib/email-change";
import {
  Field,
  Notice,
  Panel,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "~/components/ui.tsx";

interface SectionProps {
  me: Me;
  contactEmail: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "E-mailová adresa" (plan §4.3): a change is confirmed from the current
 * address, then verified on the new one; until then the current one stays.
 */
const EmailSection: Component<SectionProps> = (props) => {
  let inputRef: HTMLInputElement | undefined;
  const [isOpen, setIsOpen] = createSignal(false);
  const [newEmail, setNewEmail] = createSignal("");
  const [sentTo, setSentTo] = createSignal<string>();
  const [error, setError] = createSignal<string>();
  const [busy, setBusy] = createSignal(false);

  const open = () => {
    setIsOpen(true);
    queueMicrotask(() => inputRef?.focus());
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    const address = newEmail().trim();
    if (!EMAIL_PATTERN.test(address)) {
      setError("Zadajte e-mailovú adresu v tvare meno@domena.sk.");
      return;
    }
    if (address.toLowerCase() === props.me.user.email.toLowerCase()) {
      setError("Toto je adresa, ktorou sa prihlasujete teraz.");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const { error } = await authClient().changeEmail({
        newEmail: address,
        callbackURL: `${window.location.origin}/ucet/potvrdenie?typ=email`,
      });
      if (error) {
        setError(errorMessage(error, props.contactEmail));
        return;
      }
      rememberEmailChange(window.localStorage, address);
      setSentTo(address);
      setIsOpen(false);
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="E-mailová adresa">
      <p>
        Prihlasujete sa adresou{" "}
        <strong class="break-words">{props.me.user.email}</strong>.
      </p>
      <Show when={sentTo()}>
        <Notice kind="info">
          Na adresu <strong class="break-words">{props.me.user.email}</strong>{" "}
          sme poslali e-mail s odkazom na potvrdenie zmeny. Potom príde odkaz aj
          na adresu <strong class="break-words">{sentTo()}</strong>. Kým ho
          neotvoríte, prihlasujete sa doterajšou adresou.
        </Notice>
      </Show>
      <Show
        when={isOpen()}
        fallback={
          <SecondaryButton onClick={open} class="self-start">
            Zmeniť adresu
          </SecondaryButton>
        }
      >
        <form
          class="flex flex-col gap-y-4"
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
        >
          <Field
            ref={inputRef}
            label="Nová e-mailová adresa"
            hint="Zmenu potvrdíte odkazom, ktorý pošleme na súčasnú adresu. Potom pošleme odkaz aj na novú adresu; zmena platí po jeho otvorení."
            type="email"
            name="email"
            autocomplete="email"
            inputMode="email"
            autocapitalize="off"
            spellcheck={false}
            required
            value={newEmail()}
            onInput={(event) => setNewEmail(event.currentTarget.value)}
            error={error()}
          />
          <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
            <PrimaryButton busy={busy()}>Poslať potvrdenie</PrimaryButton>
            <TextButton
              onClick={() => {
                setIsOpen(false);
                setError(undefined);
              }}
            >
              Zrušiť
            </TextButton>
          </div>
        </form>
      </Show>
    </Panel>
  );
};

export default EmailSection;
