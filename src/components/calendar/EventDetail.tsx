import type { Component } from "solid-js";
import { For, Match, Show, Switch, createSignal, onMount } from "solid-js";
import ArrowLeft from "lucide-solid/icons/arrow-left";
import {
  LINK_BUTTON,
  Loading,
  Notice,
  SecondaryButton,
} from "~/components/ui.tsx";
import { publicApi } from "~/lib/api";
import { typeKey } from "~/lib/calendar";
import { apiOrigin } from "~/lib/env";
import {
  audienceFacts,
  deadlineLong,
  eventDays,
  priceLabel,
  whenLong,
  type CalendarEvent,
} from "~/lib/events";
import { linkify, paragraphs } from "~/lib/linkify";
import { freshForEditors, sessionStore } from "~/stores/session";
import type { TypeOption } from "./Calendar.tsx";
import EventPicture from "./EventPicture.tsx";
import ShareButton from "./ShareButton.tsx";

interface EventDetailProps {
  types: TypeOption[];
  contactEmail: string;
}

type State =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error" }
  | { kind: "ready"; event: CalendarEvent };

/** Text with its addresses as links. */
const Linked: Component<{ text: string }> = (props) => (
  <For each={linkify(props.text)}>
    {(part) =>
      "url" in part ? (
        <a
          href={part.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          class="text-vibrant-blue-dark break-words underline"
        >
          {part.url}
        </a>
      ) : (
        part.text
      )
    }
  </For>
);

/** "Komunitné centrum, Ulica 1, Košice a online" */
const placeLong = (event: CalendarEvent) => {
  const parts = [
    event.location?.name,
    event.location?.address,
    event.location?.town,
  ]
    .filter((part): part is string => Boolean(part))
    .join(", ");
  if (!parts) return event.online ? "Online" : "";
  return event.online ? `${parts} a online` : parts;
};

/**
 * `/kalendar/podujatie?id=123`, the event page of the design (plan §5.5):
 * picture, title, facts, "O čom to je", "Dobré vedieť" and the organiser's box
 * with the calendar file and sharing.
 */
const EventDetail: Component<EventDetailProps> = (props) => {
  const [state, setState] = createSignal<State>({ kind: "loading" });
  const id = Number(new URLSearchParams(window.location.search).get("id"));

  const load = async () => {
    if (!Number.isInteger(id) || id <= 0) {
      setState({ kind: "missing" });
      return;
    }
    setState({ kind: "loading" });
    try {
      const { data, response } = await publicApi().GET("/v1/events/{id}", {
        ...freshForEditors(),
        params: { path: { id } },
      });
      if (data) {
        setState({ kind: "ready", event: data });
        document.title = `${data.title} – Kompasio`;
      } else {
        setState({ kind: response.status === 404 ? "missing" : "error" });
      }
    } catch {
      setState({ kind: "error" });
    }
  };

  onMount(() => void load());

  const typeLabel = (event: CalendarEvent) =>
    props.types.find((type) => type.key === typeKey(event.type))?.label ??
    "Iné";

  /** Back to the month of the event, or to the view the visitor came from. */
  const backHref = (event: CalendarEvent) =>
    `/kalendar?mesiac=${eventDays(event).first.slice(0, 7)}`;
  const goBack = (event: MouseEvent) => {
    const from = document.referrer ? new URL(document.referrer) : null;
    if (
      from?.origin === window.location.origin &&
      from.pathname === "/kalendar" &&
      window.history.length > 1
    ) {
      event.preventDefault();
      window.history.back();
    }
  };

  const facts = (event: CalendarEvent) =>
    [
      ["Kedy", whenLong(event)],
      ["Kde", placeLong(event)],
      ["Pre koho", audienceFacts(event.audience)],
      ["Cena", priceLabel(event.price)],
      ["Vedie", event.ledBy],
      [
        "Prihlášky",
        event.registration.deadline
          ? deadlineLong(event.registration.deadline)
          : null,
      ],
    ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div
      class={`mx-auto flex w-full max-w-md flex-col px-4 pt-6 pb-16 lg:max-w-5xl
        lg:px-8`}
    >
      <Switch>
        <Match when={state().kind === "loading"}>
          <Loading />
        </Match>
        <Match when={state().kind === "missing"}>
          <h1 class="text-2xl font-semibold">Podujatie sa nenašlo</h1>
          <p class="mt-3">
            Podujatie mohlo byť z kalendára odstránené, alebo je odkaz neúplný.
          </p>
          <a href="/kalendar" class={`${LINK_BUTTON.primary} mt-6 self-start`}>
            Na kalendár podujatí
          </a>
        </Match>
        <Match when={state().kind === "error"}>
          <Notice kind="error">
            Podujatie sa nepodarilo načítať. Skontrolujte pripojenie na internet
            a skúste to znova.
          </Notice>
          <SecondaryButton class="mt-4 self-start" onClick={() => void load()}>
            Skúsiť znova
          </SecondaryButton>
        </Match>
        <Match
          when={
            state().kind === "ready" &&
            (state() as { event: CalendarEvent }).event
          }
        >
          {(event) => (
            <>
              <a
                href={backHref(event())}
                onClick={goBack}
                class={`text-vibrant-blue-dark mb-4 inline-flex min-h-11
                items-center gap-x-2 self-start font-medium`}
              >
                <ArrowLeft class="h-5 w-5" />
                Späť na kalendár
              </a>
              <EventPicture
                event={event()}
                typeLabel={typeLabel(event())}
                class="h-48 rounded-2xl md:h-64 lg:h-80"
              />
              <h1
                class={`mt-5 text-2xl leading-tight font-semibold break-words
                md:text-3xl`}
              >
                {event().title}
              </h1>
              <Show when={event().status === "cancelled"}>
                <div class="mt-4">
                  <Notice kind="error">
                    Toto podujatie je zrušené.
                    <Show when={event().cancelNote}> {event().cancelNote}</Show>
                  </Notice>
                </div>
              </Show>
              <div
                class={`mt-5 flex flex-col gap-y-6 lg:grid
                lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-x-10`}
              >
                <div class="flex flex-col gap-y-6">
                  <dl class="border-t">
                    <For each={facts(event())}>
                      {([label, value]) => (
                        <div
                          class={`grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3
                          border-b py-2.5`}
                        >
                          <dt class="text-frontier-gray">{label}</dt>
                          <dd class="font-medium">{value}</dd>
                        </div>
                      )}
                    </For>
                  </dl>
                  <Show when={event().description}>
                    <section>
                      <h2 class="mb-1 font-semibold">O čom to je</h2>
                      <For each={paragraphs(event().description)}>
                        {(paragraph) => (
                          <p class="mb-2 leading-relaxed whitespace-pre-line">
                            <Linked text={paragraph} />
                          </p>
                        )}
                      </For>
                    </section>
                  </Show>
                  <Show when={event().goodToKnow.length > 0}>
                    <section>
                      <h2 class="mb-1 font-semibold">Dobré vedieť</h2>
                      <ul class="list-disc pl-5 leading-relaxed">
                        <For each={event().goodToKnow}>
                          {(point) => <li>{point}</li>}
                        </For>
                      </ul>
                    </section>
                  </Show>
                </div>

                <aside
                  class={`bg-shuttle-white-dark flex flex-col gap-y-3
                  rounded-2xl p-4 lg:sticky lg:top-4`}
                >
                  <div>
                    <h2 class="mb-1 font-semibold">Organizuje</h2>
                    <p>{event().organizer.name}</p>
                  </div>
                  <p class="text-sm leading-relaxed">
                    <Show when={event().registration.note}>
                      <Linked text={event().registration.note!} />{" "}
                    </Show>
                    Kompasio prihlášky neprijíma.
                  </p>
                  <Show
                    when={event().organizer.email || event().organizer.phone}
                  >
                    <ul class="text-sm">
                      <Show when={event().organizer.email}>
                        {(email) => (
                          <li>
                            E-mail:{" "}
                            <a
                              href={`mailto:${email()}`}
                              class="text-vibrant-blue-dark underline"
                            >
                              {email()}
                            </a>
                          </li>
                        )}
                      </Show>
                      <Show when={event().organizer.phone}>
                        {(phone) => (
                          <li>
                            Telefón:{" "}
                            <a
                              href={`tel:${phone().replace(/[^\d+]/g, "")}`}
                              class="text-vibrant-blue-dark underline"
                            >
                              {phone()}
                            </a>
                          </li>
                        )}
                      </Show>
                    </ul>
                  </Show>
                  <Show when={event().url}>
                    {(url) => (
                      <a
                        href={url()}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        class={LINK_BUTTON.primary}
                      >
                        Viac informácií u organizátora
                      </a>
                    )}
                  </Show>
                  <div class="grid grid-cols-2 gap-2">
                    <a
                      href={`${apiOrigin()}/v1/events/${event().id}.ics`}
                      class={`${LINK_BUTTON.secondary} bg-shuttle-white min-h-11
                      px-3 text-sm`}
                    >
                      Do kalendára
                    </a>
                    <ShareButton title={event().title} url={event().shareUrl} />
                  </div>
                </aside>
              </div>
              <div
                class={`mt-8 flex flex-wrap items-center gap-x-6 gap-y-3
                text-sm`}
              >
                <a
                  href={`mailto:${props.contactEmail}?subject=${encodeURIComponent(`Problém s podujatím: ${event().title}`)}&body=${encodeURIComponent(`Odkaz na podujatie: ${event().shareUrl}\n\n`)}`}
                  class="text-vibrant-blue-dark underline"
                >
                  Nahlásiť problém
                </a>
                <Show when={sessionStore.marker()?.role === "admin"}>
                  <a
                    href={`/kalendar/upravit?id=${event().id}`}
                    class={`${LINK_BUTTON.secondary} min-h-11 text-sm`}
                  >
                    Upraviť podujatie
                  </a>
                </Show>
              </div>
            </>
          )}
        </Match>
      </Switch>
    </div>
  );
};

export default EventDetail;
