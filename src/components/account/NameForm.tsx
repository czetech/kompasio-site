import type { Component } from "solid-js";
import { Show, createSignal, onMount } from "solid-js";
import { authClient } from "~/lib/auth-client";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import { sessionStore } from "~/stores/session";
import { Field, Notice, PrimaryButton } from "~/components/ui.tsx";

export const NAME_MAX_LENGTH = 100;

interface NameFormProps {
  contactEmail: string;
  /** Called after the name is saved. */
  onDone: () => void;
}

/** The name, asked once for a new account without one (plan §4.2). */
const NameForm: Component<NameFormProps> = (props) => {
  let inputRef: HTMLInputElement | undefined;
  const [name, setName] = createSignal("");
  const [error, setError] = createSignal<string>();
  const [busy, setBusy] = createSignal(false);

  onMount(() => inputRef?.focus());

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    const value = name().trim();
    if (!value) {
      setError("Napíšte, prosím, meno.");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const { error } = await authClient().updateUser({ name: value });
      if (error) {
        setError(errorMessage(error, props.contactEmail));
        return;
      }
      await sessionStore.refresh();
      props.onDone();
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      class="flex flex-col gap-y-6"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <Notice kind="success">Ste prihlásení. Vitajte na Kompasiu!</Notice>
      <Field
        ref={inputRef}
        label="Ako vás máme oslovovať?"
        hint="Stačí krstné meno alebo prezývka."
        name="name"
        autocomplete="given-name"
        maxLength={NAME_MAX_LENGTH}
        required
        value={name()}
        onInput={(event) => setName(event.currentTarget.value)}
        error={error()}
      />
      <Show when={busy()}>
        <span class="sr-only" role="status">
          Ukladá sa…
        </span>
      </Show>
      <PrimaryButton busy={busy()}>Uložiť a pokračovať</PrimaryButton>
    </form>
  );
};

export default NameForm;
