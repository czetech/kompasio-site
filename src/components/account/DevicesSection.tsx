import type { Component } from "solid-js";
import { For, Show, createSignal, onMount } from "solid-js";
import { api, type DeviceSession } from "~/lib/api";
import { authClient } from "~/lib/auth-client";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import { describeDevice, formatDateTime } from "~/lib/device";
import { Loading, Notice, Panel, SecondaryButton } from "~/components/ui.tsx";

interface DevicesSectionProps {
  contactEmail: string;
}

/**
 * "Prihlásené zariadenia" (plan §4.1): the sessions of the account, by id;
 * session tokens never reach the page.
 */
const DevicesSection: Component<DevicesSectionProps> = (props) => {
  const [sessions, setSessions] = createSignal<DeviceSession[]>();
  const [busy, setBusy] = createSignal<string>();
  const [error, setError] = createSignal<string>();

  const load = async () => {
    try {
      const { data, error, response } = await api().GET("/v1/me/sessions");
      if (data) setSessions(data);
      else if (error !== undefined) {
        setError(errorMessage({ status: response.status }, props.contactEmail));
      }
    } catch {
      setError(NETWORK_ERROR);
    }
  };

  onMount(() => void load());

  const end = async (id: string) => {
    setBusy(id);
    setError(undefined);
    try {
      const { response } = await api().DELETE("/v1/me/sessions/{id}", {
        params: { path: { id } },
      });
      if (!response.ok && response.status !== 404) {
        setError(errorMessage({ status: response.status }, props.contactEmail));
      }
      await load();
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(undefined);
    }
  };

  const endOthers = async () => {
    setBusy("others");
    setError(undefined);
    try {
      const { error } = await authClient().revokeOtherSessions();
      if (error) setError(errorMessage(error, props.contactEmail));
      await load();
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <Panel title="Prihlásené zariadenia">
      <p>Prehliadače a zariadenia, v ktorých je váš účet prihlásený.</p>
      <Show when={error()}>
        <Notice kind="error">{error()}</Notice>
      </Show>
      <Show
        when={sessions()}
        fallback={<Show when={!error()}>{<Loading />}</Show>}
      >
        {(list) => (
          <>
            <ul class="flex flex-col gap-y-3">
              <For each={list()}>
                {(session) => (
                  <li
                    class={`flex flex-col gap-3 rounded-xl border-2 p-4
                    sm:flex-row sm:items-center sm:justify-between`}
                  >
                    <div>
                      <p class="font-medium">
                        {describeDevice(session.userAgent)}
                        <Show when={session.current}>
                          <span
                            class={`bg-vibrant-blue text-shuttle-white ml-2
                            rounded-full px-2 py-0.5 text-sm`}
                          >
                            toto zariadenie
                          </span>
                        </Show>
                      </p>
                      <p class="text-frontier-gray text-sm">
                        Prihlásené {formatDateTime(session.createdAt)}
                        <Show when={session.ipAddress}>
                          , adresa IP {session.ipAddress}
                        </Show>
                      </p>
                    </div>
                    <Show when={!session.current}>
                      <SecondaryButton
                        busy={busy() === session.id}
                        onClick={() => void end(session.id)}
                      >
                        Odhlásiť
                      </SecondaryButton>
                    </Show>
                  </li>
                )}
              </For>
            </ul>
            <Show when={list().some((session) => !session.current)}>
              <SecondaryButton
                busy={busy() === "others"}
                onClick={() => void endOthers()}
                class="self-start"
              >
                Odhlásiť všetky ostatné zariadenia
              </SecondaryButton>
            </Show>
          </>
        )}
      </Show>
    </Panel>
  );
};

export default DevicesSection;
