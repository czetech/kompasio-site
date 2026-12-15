import type { Component } from "solid-js";
import { Show, createSignal } from "solid-js";
import type { Me } from "~/lib/api";
import { authClient } from "~/lib/auth-client";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import { sessionStore } from "~/stores/session";
import { NAME_MAX_LENGTH } from "./NameForm.tsx";
import { Field, Notice, Panel, PrimaryButton } from "~/components/ui.tsx";

interface SectionProps {
  me: Me;
  contactEmail: string;
}

/** "Profil": the name (plan §4.3). */
const ProfileSection: Component<SectionProps> = (props) => {
  const [name, setName] = createSignal(props.me.user.name);
  const [error, setError] = createSignal<string>();
  const [saved, setSaved] = createSignal(false);
  const [busy, setBusy] = createSignal(false);

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setSaved(false);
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
      setSaved(true);
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Profil">
      <form
        class="flex flex-col gap-y-4"
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
      >
        <Field
          label="Meno"
          hint="Ukážeme ho v hlavičke stránky, keď ste prihlásení."
          name="name"
          autocomplete="given-name"
          maxLength={NAME_MAX_LENGTH}
          required
          value={name()}
          onInput={(event) => {
            setName(event.currentTarget.value);
            setSaved(false);
          }}
          error={error()}
        />
        <Show when={saved()}>
          <Notice kind="success">Meno sme uložili.</Notice>
        </Show>
        <PrimaryButton busy={busy()} class="self-start">
          Uložiť meno
        </PrimaryButton>
      </form>
    </Panel>
  );
};

export default ProfileSection;
