import type { Component } from "solid-js";
import { Show, createSignal, onMount } from "solid-js";
import { makeEventListener } from "@solid-primitives/event-listener";
import UserRound from "lucide-solid/icons/user-round";
import Circle from "./Circle.tsx";
import { apiOrigin } from "~/lib/env";
import { signInPath } from "~/lib/next";
import { needsAccount, sessionStore } from "~/stores/session";

/**
 * "Prihlásiť sa", or the signed-in person's menu (plan §4.3). Part of the header
 * island, so it also appears in the PHP app's pages. The marker in localStorage
 * decides what to draw; `GET /v1/me` is asked only when it exists.
 */
const AccountMenu: Component = () => {
  let rootRef!: HTMLDivElement;
  let buttonRef: HTMLButtonElement | undefined;

  // The header is rendered at build time without the marker; the account part
  // appears after hydration, so nobody sees a wrong state first.
  const [isMounted, setIsMounted] = createSignal(false);
  const [here, setHere] = createSignal("/");
  const [isOpen, setIsOpen] = createSignal(false);
  const [signOutFailed, setSignOutFailed] = createSignal(false);

  const close = () => {
    setIsOpen(false);
    setSignOutFailed(false);
  };

  const handleSignOut = async () => {
    setSignOutFailed(false);
    if (await sessionStore.signOut()) {
      close();
      if (needsAccount(window.location.pathname)) window.location.assign("/");
    } else {
      setSignOutFailed(true);
    }
  };

  onMount(() => {
    const update = () => {
      setHere(window.location.pathname + window.location.search);
      close();
    };
    update();
    setIsMounted(true);
    makeEventListener(document, "astro:after-swap", update);
    makeEventListener(document, "click", (event) => {
      // composedPath() also works inside the PHP app's shadow roots.
      if (isOpen() && !event.composedPath().includes(rootRef)) close();
    });
    makeEventListener(document, "keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        close();
        buttonRef?.focus();
      }
    });
    void sessionStore.check();
  });

  return (
    <div ref={rootRef} class="relative">
      <Show when={isMounted()} fallback={<div class="h-8 w-8" />}>
        <Show
          when={sessionStore.marker()}
          fallback={
            <a
              href={signInPath(here())}
              class={`inline-flex h-8 items-center rounded-full md:border-y-2
              md:border-r-2`}
            >
              <Circle>
                <UserRound class="h-5 w-5" />
              </Circle>
              <span class="sr-only md:not-sr-only md:pr-4 md:pl-3 md:text-sm">
                Prihlásiť sa
              </span>
            </a>
          }
        >
          {(marker) => (
            <>
              <button
                ref={buttonRef}
                type="button"
                aria-expanded={isOpen()}
                aria-controls="account-menu"
                onClick={() => (isOpen() ? close() : setIsOpen(true))}
                class={`inline-flex h-8 max-w-full items-center rounded-full
                md:border-y-2 md:border-r-2`}
              >
                <Circle class="bg-vibrant-blue text-shuttle-white">
                  <UserRound class="h-5 w-5" />
                </Circle>
                <span class="sr-only">Môj účet: </span>
                <span
                  class={`sr-only md:not-sr-only md:max-w-28 md:truncate md:pr-4
                  md:pl-3 md:text-sm`}
                >
                  {marker().name || "Môj účet"}
                </span>
              </button>
              <div
                id="account-menu"
                hidden={!isOpen()}
                class={`bg-shuttle-white absolute top-10 right-0 z-30 w-56
                rounded-2xl border-2 p-2 shadow-lg`}
              >
                <a
                  href="/ucet"
                  class="hover:bg-shuttle-white-dark block rounded-xl px-3 py-2"
                >
                  Môj účet
                </a>
                <Show when={marker().role === "admin"}>
                  <a
                    href="/kalendar/pridat"
                    class={`hover:bg-shuttle-white-dark block rounded-xl px-3
                    py-2`}
                  >
                    Pridať podujatie
                  </a>
                  <a
                    href={`${apiOrigin()}/admin`}
                    class={`hover:bg-shuttle-white-dark block rounded-xl px-3
                    py-2`}
                  >
                    Administrácia
                  </a>
                </Show>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  class={`hover:bg-shuttle-white-dark block w-full rounded-xl
                  px-3 py-2 text-left`}
                >
                  Odhlásiť sa
                </button>
                <Show when={signOutFailed()}>
                  <p role="alert" class="text-red-orange px-3 py-2 text-sm">
                    Odhlásenie sa nepodarilo. Skúste to, prosím, znova.
                  </p>
                </Show>
              </div>
            </>
          )}
        </Show>
      </Show>
    </div>
  );
};

export default AccountMenu;
