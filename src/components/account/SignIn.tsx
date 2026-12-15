import type { Component } from "solid-js";
import { Match, Show, Switch, createSignal, onMount } from "solid-js";
import { publicApi } from "~/lib/api";
import { authClient, type AuthError } from "~/lib/auth-client";
import { errorMessage, NETWORK_ERROR } from "~/lib/auth-messages";
import { apiOrigin } from "~/lib/env";
import { isInAppBrowser } from "~/lib/in-app-browser";
import { safeNext } from "~/lib/next";
import {
  parseSignInLink,
  rememberNext,
  takeRememberedNext,
} from "~/lib/sign-in-link";
import {
  availableProviders,
  type SignInProvider,
} from "~/lib/sign-in-providers";
import { sessionStore } from "~/stores/session";
import NameForm, { NAME_MAX_LENGTH } from "./NameForm.tsx";
import ProviderButtons from "./ProviderButtons.tsx";
import {
  Field,
  Loading,
  Notice,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "~/components/ui.tsx";

interface SignInProps {
  /** `/registracia` asks for the name together with the address. */
  mode: "sign-in" | "register";
  /** Address for blocked accounts and other questions. */
  contactEmail: string;
}

type Step = "checking" | "signed-in" | "email" | "code" | "name";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Where to go when the address has no `next`. */
const DEFAULT_NEXT = "/ucet";

/** Moves focus once the new step is drawn, for keyboard and screen readers. */
const focusSoon = (element: () => HTMLElement | undefined) =>
  queueMicrotask(() => element()?.focus());

/**
 * Sign-in and registration with a code sent by e-mail, or with a provider
 * (plan §4.2, §4.3). One flow for both: the account is created when the first
 * correct code is entered, and known and unknown addresses see the same screens.
 */
const SignIn: Component<SignInProps> = (props) => {
  const isRegister = props.mode === "register";

  let emailRef: HTMLInputElement | undefined;
  let codeRef: HTMLInputElement | undefined;
  let signInButtonRef: HTMLButtonElement | undefined;

  const [step, setStep] = createSignal<Step>("checking");
  const [next, setNext] = createSignal(DEFAULT_NEXT);
  const [email, setEmail] = createSignal("");
  const [name, setName] = createSignal("");
  const [code, setCode] = createSignal("");
  const [remember, setRemember] = createSignal(true);
  const [trap, setTrap] = createSignal("");
  const [fromLink, setFromLink] = createSignal(false);
  const [resent, setResent] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [emailError, setEmailError] = createSignal<string>();
  const [nameError, setNameError] = createSignal<string>();
  const [codeError, setCodeError] = createSignal<string>();
  const [formError, setFormError] = createSignal<string>();
  const [providers, setProviders] = createSignal<readonly SignInProvider[]>([]);
  const [inAppBrowser, setInAppBrowser] = createSignal(false);

  const usable = () =>
    providers().filter((p) => !inAppBrowser() || p.worksInAppBrowsers);
  const hidden = () =>
    providers().filter((p) => inAppBrowser() && !p.worksInAppBrowsers);

  const pageWithNext = (path: string) =>
    next() === DEFAULT_NEXT
      ? path
      : `${path}?next=${encodeURIComponent(next())}`;

  const providerCallback = () =>
    `/prihlasenie/dokoncenie?next=${encodeURIComponent(next())}`;

  const clearErrors = () => {
    setEmailError(undefined);
    setNameError(undefined);
    setCodeError(undefined);
    setFormError(undefined);
  };

  const finish = () => window.location.replace(next());

  const showError = (error: AuthError) => {
    const message = errorMessage(error, props.contactEmail);
    if (error.code === "INVALID_OTP") setCodeError(message);
    else setFormError(message);
  };

  const loadProviders = async () => {
    try {
      const { data } = await publicApi().GET("/v1/sign-in-providers");
      setProviders(availableProviders(data?.providers ?? []));
    } catch {
      // Without the list there are no provider buttons; the code still works.
    }
  };

  onMount(() => {
    setInAppBrowser(isInAppBrowser(navigator.userAgent));
    const params = new URLSearchParams(window.location.search);
    const toNext = (raw: string | null | undefined) =>
      safeNext(raw, {
        siteOrigin: window.location.origin,
        apiOrigin: apiOrigin(),
        fallback: DEFAULT_NEXT,
      });
    setNext(toNext(params.get("next")));
    void loadProviders();

    // The link from the e-mail: fill the code in and wait for one tap, so a
    // mail scanner opening the link uses nothing up.
    const link = parseSignInLink(window.kompasioSignInLink);
    window.kompasioSignInLink = undefined;
    if (link) {
      if (!params.has("next")) {
        setNext(toNext(takeRememberedNext(window.localStorage, link.email)));
      }
      setEmail(link.email);
      setCode(link.code);
      setFromLink(true);
      setStep("code");
      focusSoon(() => signInButtonRef);
      return;
    }

    void sessionStore.refresh().then((status) => {
      if (step() !== "checking") return;
      setStep(status === "signed-in" ? "signed-in" : "email");
    });
  });

  const sendCode = async (): Promise<boolean> => {
    clearErrors();
    setResent(false);
    const address = email().trim();
    if (!EMAIL_PATTERN.test(address)) {
      setEmailError("Zadajte e-mailovú adresu v tvare meno@domena.sk.");
      focusSoon(() => emailRef);
      return false;
    }
    if (isRegister && !name().trim()) {
      setNameError("Napíšte, prosím, meno.");
      return false;
    }
    // A bot filled in the hidden field: pretend, send nothing.
    if (trap()) return true;
    setBusy(true);
    try {
      const { error } = await authClient().emailOtp.sendVerificationOtp({
        email: address,
        type: "sign-in",
      });
      if (error) {
        showError(error);
        return false;
      }
      rememberNext(window.localStorage, address, next());
      return true;
    } catch {
      setFormError(NETWORK_ERROR);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await sendCode()) {
      setCode("");
      setFromLink(false);
      setStep("code");
      focusSoon(() => codeRef);
    }
  };

  const handleResend = async () => {
    if (await sendCode()) {
      setCode("");
      setFromLink(false);
      setResent(true);
      focusSoon(() => codeRef);
    }
  };

  const handleChangeAddress = () => {
    clearErrors();
    setResent(false);
    setFromLink(false);
    setCode("");
    setStep("email");
    focusSoon(() => emailRef);
  };

  const handleCodeSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    clearErrors();
    const otp = code().replace(/\s+/g, "");
    if (!/^\d{6}$/.test(otp)) {
      setCodeError("Kód má 6 číslic.");
      focusSoon(() => codeRef);
      return;
    }
    setBusy(true);
    try {
      const { error } = await authClient().signIn.emailOtp({
        email: email().trim(),
        otp,
        ...(isRegister && name().trim() ? { name: name().trim() } : {}),
        // Read by kompasio-core: without it the session ends with the browser.
        ...(remember() ? {} : { rememberMe: false }),
      });
      if (error) {
        showError(error);
        return;
      }
      await sessionStore.refresh();
      if (sessionStore.me() && !sessionStore.me()?.user.name) {
        setStep("name");
        return;
      }
      finish();
    } catch {
      setFormError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    const done = await sessionStore.signOut();
    setBusy(false);
    if (done) setStep("email");
    else setFormError(NETWORK_ERROR);
  };

  return (
    <div class="mx-auto flex w-full max-w-md flex-col gap-y-8 px-6 pb-16">
      <Switch>
        <Match when={step() === "checking"}>
          <Loading />
        </Match>

        <Match when={step() === "signed-in"}>
          <div class="flex flex-col gap-y-6">
            <p>
              Tento prehliadač je prihlásený k účtu{" "}
              <strong>{sessionStore.me()?.user.email}</strong>.
            </p>
            <PrimaryButton type="button" onClick={finish}>
              Pokračovať
            </PrimaryButton>
            <SecondaryButton busy={busy()} onClick={() => void handleSignOut()}>
              Prihlásiť sa k inému účtu
            </SecondaryButton>
            <Show when={formError()}>
              <Notice kind="error">{formError()}</Notice>
            </Show>
          </div>
        </Match>

        <Match when={step() === "email"}>
          <p>
            {isRegister
              ? "Účet si vytvoríte bez hesla. Na vašu e-mailovú adresu pošleme kód, ktorým ju potvrdíte."
              : "Prihlásite sa bez hesla: na vašu e-mailovú adresu pošleme kód."}
          </p>
          {/* Before every way in: a provider sign-in can create an account too. */}
          <p class="text-sm">
            Pokračovaním súhlasíte s{" "}
            <a href="/vop" class="text-vibrant-blue-dark underline">
              podmienkami používania
            </a>
            . Ako spracúvame osobné údaje, sa dočítate v{" "}
            <a href="/gdpr" class="text-vibrant-blue-dark underline">
              zásadách ochrany osobných údajov
            </a>
            .
          </p>

          <Show when={usable().length > 0}>
            <ProviderButtons
              providers={usable()}
              callbackPath={providerCallback()}
              contactEmail={props.contactEmail}
            />
            <p
              class={`text-frontier-gray flex items-center gap-x-4 text-sm
                before:h-px before:grow before:bg-current after:h-px after:grow
                after:bg-current`}
            >
              alebo
            </p>
          </Show>
          <Show when={hidden().length > 0}>
            <Notice kind="info">
              Prihlásenie cez{" "}
              {hidden()
                .map((p) => p.name)
                .join(" alebo ")}{" "}
              v tomto prehliadači nefunguje. Použite kód z e-mailu, alebo
              stránku otvorte v prehliadači Chrome či Safari.
            </Notice>
          </Show>

          <form
            class="flex flex-col gap-y-6"
            noValidate
            onSubmit={(event) => void handleEmailSubmit(event)}
          >
            <Show when={isRegister}>
              <Field
                label="Meno"
                hint="Stačí krstné meno alebo prezývka."
                name="name"
                autocomplete="given-name"
                maxLength={NAME_MAX_LENGTH}
                required
                value={name()}
                onInput={(event) => setName(event.currentTarget.value)}
                error={nameError()}
              />
            </Show>
            <Field
              ref={emailRef}
              label="E-mailová adresa"
              type="email"
              name="email"
              autocomplete="email"
              inputMode="email"
              autocapitalize="off"
              spellcheck={false}
              required
              value={email()}
              onInput={(event) => setEmail(event.currentTarget.value)}
              error={emailError()}
            />
            {/* Simple bots fill every field; people never see this one. */}
            <div
              aria-hidden="true"
              class="absolute -left-[9999px] h-px w-px overflow-hidden"
            >
              <label>
                Toto pole nechajte prázdne
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autocomplete="off"
                  value={trap()}
                  onInput={(event) => setTrap(event.currentTarget.value)}
                />
              </label>
            </div>
            <Show when={formError()}>
              <Notice kind="error">{formError()}</Notice>
            </Show>
            <PrimaryButton busy={busy()}>Poslať kód</PrimaryButton>
          </form>

          <p>
            {isRegister ? "Už máte účet? " : "Ešte nemáte účet? "}
            <a
              href={pageWithNext(isRegister ? "/prihlasenie" : "/registracia")}
              class="text-vibrant-blue-dark font-medium underline"
            >
              {isRegister ? "Prihláste sa" : "Zaregistrujte sa"}
            </a>
            .
          </p>
        </Match>

        <Match when={step() === "code"}>
          <form
            class="flex flex-col gap-y-6"
            noValidate
            onSubmit={(event) => void handleCodeSubmit(event)}
          >
            <Show
              when={fromLink()}
              fallback={
                <p>
                  Na adresu <strong class="break-words">{email()}</strong> sme
                  poslali e-mail so 6-miestnym kódom. Kód platí 10 minút.
                </p>
              }
            >
              <Notice kind="info">
                Kód z e-mailu pre <strong class="break-words">{email()}</strong>{" "}
                je doplnený. Prihlásenie dokončíte tlačidlom nižšie.
              </Notice>
            </Show>
            <Show when={resent()}>
              <Notice kind="info">
                Poslali sme nový kód. Platí len ten najnovší.
              </Notice>
            </Show>
            <Field
              ref={codeRef}
              label="Kód z e-mailu"
              name="code"
              inputMode="numeric"
              autocomplete="one-time-code"
              maxLength={7}
              required
              value={code()}
              onInput={(event) => setCode(event.currentTarget.value)}
              error={codeError()}
              class="tracking-[0.3em]"
            />
            <label class="flex min-h-11 items-center gap-x-3">
              <input
                type="checkbox"
                checked={remember()}
                onChange={(event) => setRemember(event.currentTarget.checked)}
                class="accent-vibrant-blue h-5 w-5"
              />
              Zapamätať si prihlásenie na tomto zariadení
            </label>
            <Show when={formError()}>
              <Notice kind="error">{formError()}</Notice>
            </Show>
            <PrimaryButton ref={signInButtonRef} busy={busy()}>
              {isRegister ? "Vytvoriť účet" : "Prihlásiť sa"}
            </PrimaryButton>
          </form>
          <div class="flex flex-col items-start gap-y-1">
            <p class="text-frontier-gray text-sm">
              E-mail neprišiel? Pozrite sa aj do nevyžiadanej pošty.
            </p>
            <TextButton busy={busy()} onClick={() => void handleResend()}>
              Poslať nový kód
            </TextButton>
            <TextButton onClick={handleChangeAddress}>
              Zmeniť e-mailovú adresu
            </TextButton>
          </div>
        </Match>

        <Match when={step() === "name"}>
          <NameForm contactEmail={props.contactEmail} onDone={finish} />
        </Match>
      </Switch>
    </div>
  );
};

export default SignIn;
