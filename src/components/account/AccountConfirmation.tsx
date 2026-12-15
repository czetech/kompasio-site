import type { Component, JSX } from "solid-js";
import { Match, Switch, createSignal, onMount } from "solid-js";
import { errorMessage } from "~/lib/auth-messages";
import {
  emailChangeStep,
  forgetEmailChange,
  pendingEmailChange,
} from "~/lib/email-change";
import { sessionStore } from "~/stores/session";
import { Loading, Notice } from "~/components/ui.tsx";

interface AccountConfirmationProps {
  contactEmail: string;
}

type View =
  | { kind: "checking" }
  | {
      kind: "result";
      tone: "success" | "info" | "error";
      text: JSX.Element;
      action?: { href: string; label: string };
    };

const linkClass = `bg-vibrant-blue text-shuttle-white hover:bg-vibrant-blue-dark
  inline-flex min-h-12 items-center justify-center self-start rounded-full px-6
  py-2 font-medium`;

/**
 * `/ucet/potvrdenie`, where the links from the account e-mails land: the
 * change of address (`typ=email`, both steps) and the deletion
 * (`typ=zrusenie`), with `error=<code>` when a link did not work.
 */
const AccountConfirmation: Component<AccountConfirmationProps> = (props) => {
  const [view, setView] = createSignal<View>({ kind: "checking" });

  const show = (
    tone: "success" | "info" | "error",
    text: JSX.Element,
    action?: { href: string; label: string },
  ) => setView({ kind: "result", tone, text, ...(action ? { action } : {}) });

  const emailChange = async (error: string | null) => {
    if (error) {
      show(
        "error",
        `${errorMessage(error, props.contactEmail)} O zmenu adresy môžete požiadať znova v nastaveniach účtu.`,
        { href: "/ucet", label: "Nastavenia účtu" },
      );
      return;
    }
    const pending = pendingEmailChange(window.localStorage);
    const status = await sessionStore.refresh();
    const current =
      status === "signed-in" ? sessionStore.me()?.user.email : undefined;
    switch (emailChangeStep(current, pending)) {
      case "done":
        forgetEmailChange(window.localStorage);
        show(
          "success",
          <>
            Hotovo. Odteraz sa prihlasujete adresou{" "}
            <strong class="break-words">{current}</strong>.
          </>,
          { href: "/ucet", label: "Nastavenia účtu" },
        );
        return;
      case "confirmed":
        show(
          "info",
          <>
            Ďakujeme za potvrdenie. Na adresu{" "}
            <strong class="break-words">{pending}</strong> sme poslali odkaz na
            overenie. Zmena platí, keď ho otvoríte.
          </>,
        );
        return;
      default:
        show(
          "info",
          "Ďakujeme. Ak ste potvrdili zmenu zo súčasnej adresy, otvorte ešte odkaz, ktorý sme poslali na novú adresu. Ak ste otvorili odkaz z novej adresy, zmena je hotová.",
          { href: "/ucet", label: "Nastavenia účtu" },
        );
    }
  };

  const deletion = async (error: string | null) => {
    if (error === "FAILED_TO_GET_USER_INFO") {
      show("error", errorMessage(error, props.contactEmail), {
        href: "/prihlasenie",
        label: "Prihlásiť sa",
      });
      return;
    }
    if (error) {
      show(
        "error",
        `${errorMessage(error, props.contactEmail)} Účet zostal zachovaný. Ak ho chcete zrušiť, požiadajte o to znova v nastaveniach účtu.`,
        { href: "/ucet", label: "Nastavenia účtu" },
      );
      return;
    }
    // The API ended the session; this also clears the marker.
    await sessionStore.refresh();
    show(
      "success",
      "Váš účet sme zrušili a poslali vám o tom e-mail. Ďakujeme, že ste Kompasio používali.",
      { href: "/", label: "Na úvodnú stránku" },
    );
  };

  onMount(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    if (params.get("typ") === "zrusenie") void deletion(error);
    else void emailChange(error);
  });

  return (
    <div class="mx-auto flex w-full max-w-md flex-col gap-y-6 px-6 pb-16">
      <Switch>
        <Match when={view().kind === "checking"}>
          <Loading />
        </Match>
        <Match when={view().kind === "result" && view()}>
          {(result) => {
            const shown = result() as Extract<View, { kind: "result" }>;
            return (
              <>
                <Notice kind={shown.tone}>{shown.text}</Notice>
                {shown.action && (
                  <a href={shown.action.href} class={linkClass}>
                    {shown.action.label}
                  </a>
                )}
              </>
            );
          }}
        </Match>
      </Switch>
    </div>
  );
};

export default AccountConfirmation;
