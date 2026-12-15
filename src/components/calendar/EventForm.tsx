import type { Component, JSX, ParentComponent } from "solid-js";
import {
  For,
  Match,
  Show,
  Switch,
  createSignal,
  createUniqueId,
  onMount,
} from "solid-js";
import { createStore } from "solid-js/store";
import {
  Chip,
  Field,
  LINK_BUTTON,
  Loading,
  Notice,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "~/components/ui.tsx";
import { api } from "~/lib/api";
import type { components } from "~/lib/api-types";
import { NETWORK_ERROR } from "~/lib/auth-messages";
import { apiOrigin } from "~/lib/env";
import {
  checkForm,
  emptyForm,
  FIELD_MESSAGES,
  fieldOfIssue,
  formFromEvent,
  inputFromForm,
  type EventFormState,
  type FieldName,
} from "~/lib/event-form";
import { AUDIENCE, AUDIENCE_GROUPS, type AudienceGroup } from "~/lib/events";
import { signInPath } from "~/lib/next";
import { sessionStore } from "~/stores/session";
import type { TypeOption } from "./Calendar.tsx";

type AdminEvent = components["schemas"]["AdminEventDetail"];

interface EventFormProps {
  mode: "create" | "edit";
  types: TypeOption[];
  regions: { code: string; label: string }[];
  contactEmail: string;
}

type Access =
  "checking" | "signed-out" | "not-admin" | "ready" | "missing" | "error";

const MAX_PICTURE_BYTES = 10 * 1024 * 1024;

const STATUS_TEXT: Record<string, string> = {
  published: "Zverejnené",
  cancelled: "Zrušené",
  removed: "Odstránené z kalendára",
  pending: "Čaká na schválenie",
  rejected: "Zamietnuté",
};

const inputClass = `text-space-blue min-h-12 w-full rounded-xl border-2 px-4 py-2
  focus:outline-vibrant-blue focus:outline-2 focus:outline-offset-2`;

/**
 * A section of the form, with its heading. A fieldset is as wide as its
 * content by default; min-w-0 keeps it within narrow screens.
 */
const Section: ParentComponent<{ title: string }> = (props) => (
  <fieldset class="flex min-w-0 flex-col gap-y-4 rounded-2xl border-2 p-5">
    <legend class="text-vibrant-blue px-1 text-lg font-semibold">
      {props.title}
    </legend>
    {props.children}
  </fieldset>
);

const ErrorText: Component<{ id?: string; text: string | undefined }> = (
  props,
) => (
  <Show when={props.text}>
    <p id={props.id} role="alert" class="text-red-orange text-sm">
      {props.text}
    </p>
  </Show>
);

const Checkbox: Component<{
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = (props) => (
  <label class="flex min-h-11 items-center gap-x-3">
    <input
      type="checkbox"
      checked={props.checked}
      onChange={(event) => props.onChange(event.currentTarget.checked)}
      class="accent-vibrant-blue h-5 w-5"
    />
    {props.label}
  </label>
);

const TextArea: Component<{
  label: string;
  hint?: string;
  value: string;
  rows?: number;
  maxLength?: number;
  error?: string | undefined;
  onInput: (value: string) => void;
}> = (props) => {
  const id = createUniqueId();
  return (
    <div class="flex flex-col gap-y-1">
      <label for={id} class="font-medium">
        {props.label}
      </label>
      <Show when={props.hint}>
        <p id={`${id}-hint`} class="text-frontier-gray text-sm">
          {props.hint}
        </p>
      </Show>
      <textarea
        id={id}
        rows={props.rows ?? 4}
        maxLength={props.maxLength}
        value={props.value}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.hint ? `${id}-hint` : undefined}
        onInput={(event) => props.onInput(event.currentTarget.value)}
        class={`${inputClass} border-frontier-gray`}
        classList={{ "border-red-orange": !!props.error }}
      />
      <ErrorText text={props.error} />
    </div>
  );
};

/**
 * `/kalendar/pridat` and `/kalendar/upravit?id=123` (plan §5.5), for admins in
 * milestone M2: the fields of §5.3 in the words of the event page.
 */
const EventForm: Component<EventFormProps> = (props) => {
  const [access, setAccess] = createSignal<Access>("checking");
  const [form, setForm] = createStore<EventFormState>(emptyForm());
  const [event, setEvent] = createSignal<AdminEvent>();
  const [errors, setErrors] = createStore<Partial<Record<FieldName, string>>>(
    {},
  );
  const [formError, setFormError] = createSignal<string>();
  const [notice, setNotice] = createSignal<string>();
  const [busy, setBusy] = createSignal(false);
  const [picturePreview, setPicturePreview] = createSignal<string | null>(null);
  const [pictureBusy, setPictureBusy] = createSignal(false);
  const [confirming, setConfirming] = createSignal<"cancel" | "remove" | null>(
    null,
  );
  const [statusNote, setStatusNote] = createSignal("");
  const id = Number(new URLSearchParams(window.location.search).get("id"));

  const field = <K extends keyof EventFormState>(key: K) => ({
    value: form[key] as string,
    onInput: (input: Event & { currentTarget: HTMLInputElement }) =>
      setForm(key, input.currentTarget.value as EventFormState[K]),
  });

  const loadEvent = async () => {
    const { data, response } = await api().GET("/v1/admin/events/{id}", {
      params: { path: { id } },
    });
    if (!data) {
      setAccess(response.status === 404 ? "missing" : "error");
      return;
    }
    setEvent(data);
    setForm(formFromEvent(data));
    setPicturePreview(
      data.picture?.url ??
        (data.pictureId
          ? `${apiOrigin()}/v1/me/event-pictures/${data.pictureId}`
          : null),
    );
    setAccess("ready");
  };

  onMount(async () => {
    const status = await sessionStore.refresh();
    if (status === "signed-out") return setAccess("signed-out");
    if (status === "unreachable") return setAccess("error");
    if (sessionStore.me()?.user.role !== "admin") return setAccess("not-admin");
    if (props.mode === "create") return setAccess("ready");
    if (!Number.isInteger(id) || id <= 0) return setAccess("missing");
    try {
      await loadEvent();
    } catch {
      setAccess("error");
    }
  });

  const showProblems = (fields: FieldName[]) => {
    setErrors(
      Object.fromEntries(fields.map((name) => [name, FIELD_MESSAGES[name]])),
    );
    setFormError(
      fields.length > 0
        ? "Niektoré polia treba opraviť. Sú označené nižšie."
        : undefined,
    );
    const first = fields[0];
    if (first) {
      queueMicrotask(() =>
        document
          .querySelector<HTMLElement>(`[data-field="${first}"]`)
          ?.scrollIntoView({
            block: "center",
          }),
      );
    }
  };

  const uploadPicture = async (file: File) => {
    setErrors("picture", undefined);
    if (file.size > MAX_PICTURE_BYTES) {
      setErrors("picture", "Obrázok je väčší ako 10 MB.");
      return;
    }
    setPictureBusy(true);
    try {
      // Read first: the file stays readable even after the field is cleared.
      const data = await file.arrayBuffer();
      const response = await fetch(`${apiOrigin()}/v1/me/event-pictures`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": file.type || "application/octet-stream" },
        body: data,
      });
      if (response.status === 201) {
        const picture = (await response.json()) as { id: string };
        setForm("pictureId", picture.id);
        setPicturePreview(URL.createObjectURL(file));
      } else {
        setErrors(
          "picture",
          response.status === 413
            ? "Obrázok je väčší ako 10 MB."
            : response.status === 415
              ? "Nahrajte obrázok vo formáte JPEG, PNG alebo WebP."
              : response.status === 429
                ? "Dnes ste nahrali priveľa obrázkov. Skúste to, prosím, zajtra."
                : "Obrázok sa nepodarilo nahrať. Skúste to, prosím, znova.",
        );
      }
    } catch {
      setErrors("picture", NETWORK_ERROR);
    } finally {
      setPictureBusy(false);
    }
  };

  const submit = async (submitEvent: SubmitEvent) => {
    submitEvent.preventDefault();
    setNotice(undefined);
    const problems = checkForm(form);
    showProblems(problems);
    if (problems.length > 0) return;
    setBusy(true);
    try {
      const body = inputFromForm(form);
      const current = event();
      const result =
        props.mode === "edit" && current
          ? await api().PUT("/v1/admin/events/{id}", {
              params: { path: { id: current.id } },
              body: { ...body, revision: current.revision },
            })
          : await api().POST("/v1/admin/events", { body });
      const { data, response } = result;
      if (data) {
        window.location.assign(`/kalendar/podujatie?id=${data.id}`);
        return;
      }
      if (response.status === 409) {
        setFormError(
          "Podujatie medzitým zmenil niekto iný. Načítajte ho znova; vaše úpravy sa neuložili.",
        );
      } else if (response.status === 422) {
        const issues =
          (
            result.error as unknown as {
              issues?: { path: (string | number)[] }[];
            }
          )?.issues ?? [];
        const fields = [
          ...new Set(
            issues
              .map((issue) => fieldOfIssue(issue.path))
              .filter((name): name is FieldName => name !== undefined),
          ),
        ];
        showProblems(fields);
        if (fields.length === 0) setFormError("Niektoré polia treba opraviť.");
      } else {
        setFormError(
          "Podujatie sa nepodarilo uložiť. Skúste to, prosím, znova.",
        );
      }
    } catch {
      setFormError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (
    action: "cancel" | "reactivate" | "remove" | "restore",
  ) => {
    const current = event();
    if (!current) return;
    setBusy(true);
    setFormError(undefined);
    try {
      const { data } = await api().POST(`/v1/admin/events/{id}/${action}`, {
        params: { path: { id: current.id } },
        body: { note: statusNote().trim() || null },
      });
      if (!data) {
        setFormError(
          "Stav podujatia sa nepodarilo zmeniť. Načítajte stránku znova.",
        );
        return;
      }
      await loadEvent();
      setConfirming(null);
      setStatusNote("");
      setNotice(
        {
          cancel: "Podujatie je označené ako zrušené.",
          reactivate: "Podujatie už nie je zrušené.",
          remove: "Podujatie je odstránené z kalendára.",
          restore: "Podujatie je späť v kalendári.",
        }[action],
      );
    } catch {
      setFormError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const toggleAudience = (group: AudienceGroup) =>
    setForm("audience", (current) =>
      current.includes(group)
        ? current.filter((g) => g !== group)
        : [...current, group],
    );

  const contactGiven = () => Boolean(form.email.trim() || form.phone.trim());

  const statusActions = (): JSX.Element => {
    const current = event();
    if (!current) return null;
    return (
      <section class="flex flex-col gap-y-3 rounded-2xl border-2 p-5">
        <h2 class="text-vibrant-blue text-lg font-semibold">Stav podujatia</h2>
        <p>
          {STATUS_TEXT[current.status] ?? current.status}
          <Show when={current.cancelNote}> – {current.cancelNote}</Show>
        </p>
        <Switch>
          <Match when={confirming() === "cancel"}>
            <Field
              label="Dôvod zrušenia (zobrazí sa návštevníkom)"
              value={statusNote()}
              maxLength={500}
              onInput={(input) => setStatusNote(input.currentTarget.value)}
            />
            <div class="flex flex-wrap gap-3">
              <PrimaryButton
                type="button"
                busy={busy()}
                onClick={() => void changeStatus("cancel")}
              >
                Označiť ako zrušené
              </PrimaryButton>
              <TextButton onClick={() => setConfirming(null)}>Späť</TextButton>
            </div>
          </Match>
          <Match when={confirming() === "remove"}>
            <p>
              Podujatie zmizne z kalendára aj z odkazov, ktoré ľudia zdieľali.
              Neskôr ho môžete vrátiť.
            </p>
            <div class="flex flex-wrap gap-3">
              <PrimaryButton
                type="button"
                busy={busy()}
                onClick={() => void changeStatus("remove")}
              >
                Odstrániť z kalendára
              </PrimaryButton>
              <TextButton onClick={() => setConfirming(null)}>Späť</TextButton>
            </div>
          </Match>
          <Match when={true}>
            <div class="flex flex-wrap gap-3">
              <Show when={current.status === "published"}>
                <SecondaryButton onClick={() => setConfirming("cancel")}>
                  Zrušiť podujatie
                </SecondaryButton>
              </Show>
              <Show when={current.status === "cancelled"}>
                <SecondaryButton
                  busy={busy()}
                  onClick={() => void changeStatus("reactivate")}
                >
                  Obnoviť podujatie
                </SecondaryButton>
              </Show>
              <Show when={current.status === "removed"}>
                <SecondaryButton
                  busy={busy()}
                  onClick={() => void changeStatus("restore")}
                >
                  Vrátiť do kalendára
                </SecondaryButton>
              </Show>
              <Show when={current.status !== "removed"}>
                <SecondaryButton
                  class="text-red-orange"
                  onClick={() => setConfirming("remove")}
                >
                  Odstrániť z kalendára
                </SecondaryButton>
              </Show>
            </div>
          </Match>
        </Switch>
      </section>
    );
  };

  return (
    <div class="mx-auto flex w-full max-w-2xl flex-col gap-y-6 px-4 pb-16">
      <Switch>
        <Match when={access() === "checking"}>
          <Loading />
        </Match>
        <Match when={access() === "signed-out" || access() === "not-admin"}>
          <p>
            Podujatia do kalendára zatiaľ pridávajú správcovia Kompasia. Ak
            organizujete podujatie, pošlite nám ho na{" "}
            <a
              href={`mailto:${props.contactEmail}`}
              class="text-vibrant-blue-dark underline"
            >
              {props.contactEmail}
            </a>
            .
          </p>
          <Show when={access() === "signed-out"}>
            <a
              href={signInPath(
                window.location.pathname + window.location.search,
              )}
              class={`${LINK_BUTTON.primary} self-start`}
            >
              Prihlásiť sa
            </a>
          </Show>
        </Match>
        <Match when={access() === "missing"}>
          <p>Podujatie sa nenašlo.</p>
          <a href="/kalendar" class={`${LINK_BUTTON.primary} self-start`}>
            Na kalendár podujatí
          </a>
        </Match>
        <Match when={access() === "error"}>
          <Notice kind="error">{NETWORK_ERROR}</Notice>
        </Match>
        <Match when={access() === "ready"}>
          <Show when={notice()}>
            <Notice kind="success">{notice()}</Notice>
          </Show>
          <Show when={props.mode === "edit"}>{statusActions()}</Show>
          <form
            class="flex flex-col gap-y-6"
            noValidate
            onSubmit={(e) => void submit(e)}
          >
            <Show when={formError()}>
              <Notice kind="error">{formError()}</Notice>
            </Show>

            <Section title="Čo">
              <div
                data-field="type"
                role="group"
                aria-label="Typ podujatia"
                class="flex flex-col gap-y-2"
              >
                <span class="font-medium">Typ podujatia</span>
                <div class="flex flex-wrap gap-2">
                  <For each={props.types}>
                    {(type) => (
                      <Chip
                        pressed={form.type === `event:${type.key}`}
                        onClick={() => setForm("type", `event:${type.key}`)}
                      >
                        {type.label}
                      </Chip>
                    )}
                  </For>
                </div>
                <ErrorText text={errors.type} />
              </div>
              <div data-field="title">
                <Field
                  label="Názov"
                  maxLength={120}
                  required
                  {...field("title")}
                  error={errors.title}
                />
              </div>
              <div data-field="description">
                <TextArea
                  label="O čom to je"
                  hint="Obyčajný text; odkazy začínajúce https:// budú klikateľné."
                  rows={6}
                  maxLength={4000}
                  value={form.description}
                  onInput={(value) => setForm("description", value)}
                  error={errors.description}
                />
              </div>
              <div data-field="picture" class="flex flex-col gap-y-2">
                <span class="font-medium">Obrázok (nepovinný)</span>
                <p class="text-frontier-gray text-sm">
                  Bez obrázka sa ukáže ilustrácia typu podujatia. JPEG, PNG
                  alebo WebP, najviac 10 MB. Nahrajte len obrázok, ktorý smiete
                  zverejniť.
                </p>
                <Show when={picturePreview()}>
                  {(src) => (
                    <img
                      src={src()}
                      alt="Náhľad obrázka"
                      class="h-40 w-full rounded-2xl object-cover"
                    />
                  )}
                </Show>
                <div class="flex flex-wrap items-center gap-3">
                  <label class={`${LINK_BUTTON.secondary} cursor-pointer`}>
                    {form.pictureId ? "Vybrať iný obrázok" : "Vybrať obrázok"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      class="sr-only"
                      onChange={(input) => {
                        const field = input.currentTarget;
                        const file = field.files?.[0];
                        if (!file) return;
                        // Cleared afterwards, so the same file can be chosen again.
                        void uploadPicture(file).finally(() => {
                          field.value = "";
                        });
                      }}
                    />
                  </label>
                  <Show when={form.pictureId}>
                    <TextButton
                      onClick={() => {
                        setForm("pictureId", null);
                        setPicturePreview(null);
                      }}
                    >
                      Bez obrázka
                    </TextButton>
                  </Show>
                  <Show when={pictureBusy()}>
                    <span role="status" class="text-sm">
                      Nahráva sa…
                    </span>
                  </Show>
                </div>
                <ErrorText text={errors.picture} />
              </div>
            </Section>

            <Section title="Kedy">
              <Checkbox
                label="Celodenné (bez času)"
                checked={form.allDay}
                onChange={(checked) => setForm("allDay", checked)}
              />
              <div
                data-field="startDate"
                class="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <Field
                  label="Začiatok, dátum"
                  type="date"
                  required
                  {...field("startDate")}
                  error={errors.startDate}
                />
                <Show when={!form.allDay}>
                  <Field
                    label="Začiatok, čas"
                    type="time"
                    required
                    {...field("startTime")}
                  />
                </Show>
              </div>
              <div
                data-field="endDate"
                class="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <Field
                  label={
                    form.allDay
                      ? "Posledný deň (nepovinné)"
                      : "Koniec, dátum (nepovinné)"
                  }
                  hint="Len ak podujatie trvá viac dní."
                  type="date"
                  {...field("endDate")}
                  error={errors.endDate}
                />
                <Show when={!form.allDay}>
                  <Field
                    label="Koniec, čas (nepovinné)"
                    type="time"
                    {...field("endTime")}
                  />
                </Show>
              </div>
            </Section>

            <Section title="Kde">
              <div data-field="place" class="flex flex-wrap gap-x-6">
                <Checkbox
                  label="Osobne"
                  checked={form.inPerson}
                  onChange={(c) => setForm("inPerson", c)}
                />
                <Checkbox
                  label="Online"
                  checked={form.online}
                  onChange={(c) => setForm("online", c)}
                />
              </div>
              <ErrorText text={errors.place} />
              <Show when={form.inPerson}>
                <div
                  data-field="town"
                  class="grid grid-cols-1 gap-4 sm:grid-cols-2"
                >
                  <Field
                    label="Obec alebo mesto"
                    maxLength={80}
                    {...field("town")}
                    error={errors.town}
                  />
                  <div data-field="countyCode" class="flex flex-col gap-y-1">
                    <label for="event-county" class="font-medium">
                      Kraj
                    </label>
                    <select
                      id="event-county"
                      value={form.countyCode}
                      aria-invalid={errors.countyCode ? true : undefined}
                      onChange={(input) =>
                        setForm("countyCode", input.currentTarget.value)
                      }
                      class={`${inputClass} border-frontier-gray
                        bg-shuttle-white`}
                      classList={{ "border-red-orange": !!errors.countyCode }}
                    >
                      <option value="">Vyberte kraj</option>
                      <For each={props.regions}>
                        {(region) => (
                          <option value={region.code}>{region.label}</option>
                        )}
                      </For>
                    </select>
                    <ErrorText text={errors.countyCode} />
                  </div>
                </div>
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Miesto (nepovinné)"
                    hint="Napríklad názov centra."
                    maxLength={120}
                    {...field("venue")}
                  />
                  <Field
                    label="Adresa (nepovinné)"
                    maxLength={200}
                    {...field("address")}
                  />
                </div>
              </Show>
              <Show when={form.online}>
                <p class="text-frontier-gray text-sm">
                  Odkaz na pripojenie Kompasio nezverejňuje; dostanú ho od
                  organizátora tí, ktorí sa prihlásia.
                </p>
              </Show>
            </Section>

            <Section title="Pre koho">
              <div
                data-field="audience"
                role="group"
                aria-label="Pre koho"
                class="flex flex-wrap gap-2"
              >
                <For each={AUDIENCE_GROUPS}>
                  {(group) => (
                    <Chip
                      pressed={form.audience.includes(group)}
                      onClick={() => toggleAudience(group)}
                    >
                      {AUDIENCE[group].facts.charAt(0).toUpperCase() +
                        AUDIENCE[group].facts.slice(1)}
                    </Chip>
                  )}
                </For>
              </div>
              <ErrorText text={errors.audience} />
              <Show when={form.audience.includes("children")}>
                <div data-field="ages" class="grid grid-cols-2 gap-4">
                  <Field
                    label="Vek detí od"
                    type="number"
                    min={0}
                    max={99}
                    inputMode="numeric"
                    {...field("ageFrom")}
                    error={errors.ages}
                  />
                  <Field
                    label="do"
                    type="number"
                    min={0}
                    max={99}
                    inputMode="numeric"
                    {...field("ageTo")}
                  />
                </div>
              </Show>
              <Field
                label="Vlastný popis (nepovinné)"
                hint="Ukáže sa namiesto skupín, napríklad „Rodičia školákov“."
                maxLength={60}
                {...field("audienceNote")}
              />
            </Section>

            <Section title="Cena a prihlásenie">
              <div
                role="radiogroup"
                aria-label="Cena"
                class="flex flex-wrap gap-2"
              >
                <Chip pressed={form.free} onClick={() => setForm("free", true)}>
                  Zadarmo
                </Chip>
                <Chip
                  pressed={!form.free}
                  onClick={() => setForm("free", false)}
                >
                  Platené
                </Chip>
              </div>
              <Show when={!form.free}>
                <div data-field="priceText">
                  <Field
                    label="Cena"
                    hint="Napríklad „120 €“ alebo „5 € za rodinu“."
                    maxLength={60}
                    {...field("priceText")}
                    error={errors.priceText}
                  />
                </div>
              </Show>
              <div data-field="deadline">
                <Field
                  label="Prihlášky do (nepovinné)"
                  type="date"
                  {...field("deadline")}
                  error={errors.deadline}
                />
              </div>
              <TextArea
                label="Ako sa prihlásiť (nepovinné)"
                hint="Napríklad „Prihlášku a voľné miesta nájdete na stránke organizátora.“"
                rows={2}
                maxLength={200}
                value={form.registrationNote}
                onInput={(value) => setForm("registrationNote", value)}
              />
            </Section>

            <Section title="Dobré vedieť">
              <div data-field="goodToKnow">
                <TextArea
                  label="Body (nepovinné)"
                  hint="Každý bod na nový riadok, najviac 6. Napríklad veľkosť skupiny, tichá miestnosť, či musí byť zapnutá kamera."
                  rows={4}
                  value={form.goodToKnow}
                  onInput={(value) => setForm("goodToKnow", value)}
                  error={errors.goodToKnow}
                />
              </div>
              <Field
                label="Vedie (nepovinné)"
                hint="Osoba alebo profesia, napríklad „Špeciálna pedagogička“."
                maxLength={80}
                {...field("ledBy")}
              />
            </Section>

            <Section title="Organizátor">
              <div data-field="organizerName">
                <Field
                  label="Názov organizátora"
                  maxLength={120}
                  {...field("organizerName")}
                  error={errors.organizerName}
                />
              </div>
              <div data-field="url">
                <Field
                  label="Odkaz na podujatie u organizátora"
                  hint="Stránka, kde sa ľudia dozvedia viac a prihlásia sa. Ak ju organizátor nemá, uveďte e-mail alebo telefón."
                  type="url"
                  inputMode="url"
                  maxLength={500}
                  {...field("url")}
                  error={errors.url}
                />
              </div>
              <div
                data-field="email"
                class="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <Field
                  label="E-mail (nepovinné)"
                  type="email"
                  inputMode="email"
                  maxLength={200}
                  {...field("email")}
                  error={errors.email}
                />
                <Field
                  label="Telefón (nepovinné)"
                  type="tel"
                  inputMode="tel"
                  maxLength={40}
                  {...field("phone")}
                />
              </div>
              <Show when={contactGiven()}>
                <div data-field="consent">
                  <Checkbox
                    label="Organizátor súhlasí so zverejnením e-mailu a telefónu"
                    checked={form.consent}
                    onChange={(checked) => setForm("consent", checked)}
                  />
                  <ErrorText text={errors.consent} />
                </div>
              </Show>
            </Section>

            <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
              <PrimaryButton busy={busy()}>
                {props.mode === "edit" ? "Uložiť zmeny" : "Zverejniť podujatie"}
              </PrimaryButton>
              <a
                href={
                  props.mode === "edit" && event()
                    ? `/kalendar/podujatie?id=${event()!.id}`
                    : "/kalendar"
                }
                class="text-vibrant-blue-dark font-medium underline"
              >
                Zrušiť
              </a>
            </div>
          </form>
        </Match>
      </Switch>
    </div>
  );
};

export default EventForm;
