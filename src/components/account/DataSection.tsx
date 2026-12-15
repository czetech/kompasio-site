import type { Component } from "solid-js";
import { Show, createSignal } from "solid-js";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import { apiOrigin } from "~/lib/env";
import { Notice, Panel, SecondaryButton } from "~/components/ui.tsx";

interface DataSectionProps {
  contactEmail: string;
}

/** "Moje údaje" (plan §7): everything stored about the person, as JSON. */
const DataSection: Component<DataSectionProps> = (props) => {
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string>();

  const download = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const response = await fetch(`${apiOrigin()}/v1/me/export`, {
        credentials: "include",
      });
      if (!response.ok) {
        setError(errorMessage({ status: response.status }, props.contactEmail));
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "kompasio-moje-udaje.json";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Moje údaje">
      <p>
        Stiahnete si všetko, čo o vás Kompasio uchováva: údaje účtu, prepojené
        účty a prihlásenia. Súbor je vo formáte JSON.
      </p>
      <Show when={error()}>
        <Notice kind="error">{error()}</Notice>
      </Show>
      <SecondaryButton
        busy={busy()}
        onClick={() => void download()}
        class="self-start"
      >
        Stiahnuť moje údaje
      </SecondaryButton>
    </Panel>
  );
};

export default DataSection;
