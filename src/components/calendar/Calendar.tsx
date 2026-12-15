import type { Component } from "solid-js";
import {
  For,
  Match,
  Show,
  Switch,
  createEffect,
  createMemo,
  createSignal,
  on,
  onMount,
} from "solid-js";
import { makeEventListener } from "@solid-primitives/event-listener";
import ChevronDown from "lucide-solid/icons/chevron-down";
import ChevronLeft from "lucide-solid/icons/chevron-left";
import ChevronRight from "lucide-solid/icons/chevron-right";
import {
  Chip,
  LINK_BUTTON,
  Notice,
  SecondaryButton,
} from "~/components/ui.tsx";
import type { Onboarding } from "~/content/schemas";
import { api, publicApi } from "~/lib/api";
import {
  activeFilters,
  answerFilter,
  buildGrid,
  eventsOn,
  firstMonth,
  lastMonth,
  monthRange,
  parseView,
  serializeView,
  typeKey,
  visibleEvents,
  type Form,
  type ViewState,
} from "~/lib/calendar";
import { typeStyle } from "~/lib/event-types";
import {
  countLabel,
  dayHeading,
  monthName,
  monthTitle,
  type CalendarEvent,
} from "~/lib/events";
import { addMonths, slovakDate } from "~/lib/slovak-time";
import { answersFromTags, answersStore } from "~/stores/answers";
import { freshForEditors, sessionStore } from "~/stores/session";
import EventCard from "./EventCard.tsx";
import MonthGrid from "./MonthGrid.tsx";
import Questionnaire from "./Questionnaire.tsx";

export interface TypeOption {
  /** Without the namespace, e.g. `camp`. */
  key: string;
  label: string;
}

interface CalendarProps {
  types: TypeOption[];
  /** Questions the calendar can use, from `content/onboarding.yaml`. */
  questions: Onboarding["questions"];
  contactEmail: string;
}

type MonthData = CalendarEvent[] | "loading" | "error";

const ARROW = `text-vibrant-blue hover:bg-shuttle-white-dark flex h-11 w-11
  items-center justify-center rounded-full border-2
  focus-visible:outline-vibrant-blue focus-visible:outline-2
  focus-visible:outline-offset-2`;

/** All events of a month, following the cursor. */
const fetchMonth = async (month: string): Promise<CalendarEvent[]> => {
  const events: CalendarEvent[] = [];
  let cursor: string | undefined;
  do {
    const { data, error } = await publicApi().GET("/v1/events", {
      ...freshForEditors(),
      params: {
        query: {
          ...monthRange(month),
          limit: 200,
          ...(cursor ? { cursor } : {}),
        },
      },
    });
    if (error || !data) throw new Error("events");
    events.push(...data.items);
    cursor = data.nextCursor ?? undefined;
  } while (cursor);
  return events;
};

/**
 * `/kalendar`, the month view of the design (plan §5.5): filters, the month
 * with a mark for each event, the month's events as cards; tapping a day
 * narrows the list. On wide screens the calendar stands left of the cards.
 */
const Calendar: Component<CalendarProps> = (props) => {
  let barRef: HTMLDivElement | undefined;
  let legendRef: HTMLDivElement | undefined;
  let topRef: HTMLDivElement | undefined;

  const now = new Date();
  const today = slovakDate(now);
  const typeKeys = props.types.map((type) => type.key);
  const typeLabel = (tag: string) =>
    props.types.find((type) => type.key === typeKey(tag))?.label ?? "Iné";

  const [view, setView] = createSignal<ViewState>(
    parseView(window.location.search, today, typeKeys),
  );
  const [months, setMonths] = createSignal<Record<string, MonthData>>({});
  const [compact, setCompact] = createSignal(false);

  // ----- data -----

  const load = async (month: string, force = false) => {
    const current = months()[month];
    if (!force && current && current !== "error") return;
    setMonths((all) => ({ ...all, [month]: "loading" }));
    try {
      const events = await fetchMonth(month);
      setMonths((all) => ({ ...all, [month]: events }));
    } catch {
      setMonths((all) => ({ ...all, [month]: "error" }));
    }
  };

  const monthData = () => months()[view().month] ?? "loading";

  // ----- questionnaire -----

  const questionnaireOn = () =>
    answersStore.hasAnswers() && !answersStore.state.off;

  const filters = createMemo(() => {
    const state = view();
    return {
      events: (() => {
        const data = monthData();
        return Array.isArray(data)
          ? visibleEvents(
              data,
              state,
              questionnaireOn() ? answerFilter(answersStore.tags()) : null,
              now,
            )
          : [];
      })(),
      active: activeFilters(state, questionnaireOn()),
    };
  });

  /** Answers follow the account: the account's win, a new one gets the browser's. */
  const syncAnswersWithAccount = async () => {
    if (!sessionStore.marker()) return;
    try {
      const { data, response } = await api().GET("/v1/me/profile");
      if (data) {
        const fromAccount = answersFromTags(props.questions, data.tags);
        if (Object.keys(fromAccount).length > 0) {
          answersStore.setAnswers(fromAccount);
          return;
        }
      }
      if ((data || response.status === 404) && answersStore.hasAnswers()) {
        await saveAnswersToAccount();
      }
    } catch {
      // The answers in this browser keep working.
    }
  };

  const saveAnswersToAccount = async () => {
    if (!sessionStore.marker()) return;
    try {
      await api().PUT("/v1/me/profile", {
        body: { tags: answersStore.tags() },
      });
    } catch {
      // Saved next time.
    }
  };

  // ----- view state and the address -----

  const update = (changes: Partial<ViewState>) => {
    setView((state) => ({ ...state, ...changes }));
  };

  createEffect(
    on(view, (state) => {
      window.history.replaceState(
        window.history.state,
        "",
        `/kalendar${serializeView(state, today)}`,
      );
      void load(state.month);
    }),
  );

  const selectedDate = () => {
    const { month, day } = view();
    return day === null ? null : `${month}-${String(day).padStart(2, "0")}`;
  };

  const grid = createMemo(() =>
    buildGrid(view().month, filters().events, today),
  );

  const shown = () => {
    const date = selectedDate();
    return date ? eventsOn(filters().events, date) : filters().events;
  };

  const goToMonth = (delta: number) => {
    update({ month: addMonths(view().month, delta), day: null });
    topRef?.scrollIntoView({ block: "start" });
  };

  const pickDay = (date: string) => {
    const day = Number(date.slice(8));
    update({ day: view().day === day ? null : day });
  };

  const flip = <T,>(list: T[], value: T) =>
    list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];

  const toggleType = (type: string) =>
    update({ types: flip(view().types, type), day: null });

  const toggleForm = (form: Form) =>
    update({ forms: flip(view().forms, form), day: null });

  const clearFilters = () => {
    update({ types: [], forms: [], free: false, day: null });
    if (questionnaireOn()) answersStore.setOff(true);
  };

  const scrollToCalendar = () => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    topRef?.scrollIntoView({
      behavior: calm ? "auto" : "smooth",
      block: "start",
    });
  };

  // "Ukázať kalendár a filtre" once grid and chips have scrolled under the bar.
  const updateCompact = () => {
    if (!barRef || !legendRef) return;
    const wide = window.matchMedia("(min-width: 64rem)").matches;
    setCompact(
      !wide &&
        legendRef.getBoundingClientRect().bottom <=
          barRef.getBoundingClientRect().bottom,
    );
  };

  onMount(() => {
    makeEventListener(window, "scroll", updateCompact, { passive: true });
    makeEventListener(window, "resize", updateCompact, { passive: true });
    void syncAnswersWithAccount();
  });

  const monthBar = (
    <div
      ref={barRef}
      class={`bg-shuttle-white sticky top-0 z-10 grid grid-cols-[3rem_1fr_3rem]
        items-center border-y-2 py-2 lg:static lg:border-t-0`}
    >
      <span>
        <Show when={view().month > firstMonth(today)}>
          <button
            type="button"
            aria-label="Predchádzajúci mesiac"
            onClick={() => goToMonth(-1)}
            class={ARROW}
          >
            <ChevronLeft class="h-6 w-6" />
          </button>
        </Show>
      </span>
      <div
        class={"flex min-h-12 flex-col items-center justify-center text-center"}
      >
        <h2 class="text-lg leading-tight font-semibold">
          {monthTitle(view().month)}
        </h2>
        <Show
          when={compact()}
          fallback={
            <span class="text-frontier-gray text-sm" aria-live="polite">
              <Show when={Array.isArray(monthData())} fallback="Načítava sa…">
                {countLabel(filters().events.length)}
              </Show>
            </span>
          }
        >
          <button
            type="button"
            onClick={scrollToCalendar}
            class={`text-vibrant-blue flex items-center gap-x-1 text-sm
              font-medium`}
          >
            Ukázať kalendár a filtre
            {filters().active > 0 ? ` (${filters().active})` : ""}
            <ChevronDown class="h-4 w-4" stroke-width={3} />
          </button>
        </Show>
      </div>
      <span class="flex justify-end">
        <Show when={view().month < lastMonth(today)}>
          <button
            type="button"
            aria-label="Nasledujúci mesiac"
            onClick={() => goToMonth(1)}
            class={ARROW}
          >
            <ChevronRight class="h-6 w-6" />
          </button>
        </Show>
      </span>
    </div>
  );

  return (
    <div
      ref={topRef}
      class={`mx-auto flex w-full max-w-md scroll-mt-2 flex-col px-4 pb-16
        lg:grid lg:max-w-7xl lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start
        lg:gap-x-10 lg:px-8`}
    >
      {/* On phones its parts flow with the list, so the month bar can stick over it. */}
      <div class="contents lg:sticky lg:top-4 lg:flex lg:flex-col">
        <div class="flex flex-col gap-y-2 pb-3">
          <Questionnaire
            questions={props.questions}
            on={questionnaireOn()}
            onChange={() => {
              update({ day: null });
              void saveAnswersToAccount();
            }}
          />
          <div
            role="group"
            aria-label="Forma a cena"
            class="flex flex-wrap gap-2"
          >
            <For
              each={
                [
                  ["online", "Online"],
                  ["osobne", "Osobne"],
                ] as [Form, string][]
              }
            >
              {([form, label]) => (
                <Chip
                  pressed={view().forms.includes(form)}
                  onClick={() => toggleForm(form)}
                >
                  {label}
                </Chip>
              )}
            </For>
            <Chip
              pressed={view().free}
              onClick={() => update({ free: !view().free, day: null })}
            >
              Zadarmo
            </Chip>
          </div>
        </div>

        {monthBar}

        <div class="flex flex-col gap-y-3 pt-3">
          <MonthGrid grid={grid()} selected={selectedDate()} onPick={pickDay} />
          <div
            ref={legendRef}
            role="group"
            aria-label="Typ podujatia"
            class="flex flex-wrap gap-2"
          >
            <For each={props.types}>
              {(type) => {
                const pressed = () => view().types.includes(type.key);
                return (
                  <Chip
                    pressed={pressed()}
                    onClick={() => toggleType(type.key)}
                    class="grow"
                  >
                    <span
                      aria-hidden="true"
                      class="h-2.5 w-2.5 shrink-0 rounded-full border-2"
                      classList={{
                        [typeStyle(type.key).mark]: true,
                        "border-shuttle-white": pressed(),
                        [typeStyle(type.key).ring]: !pressed(),
                      }}
                    />
                    {type.label}
                  </Chip>
                );
              }}
            </For>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-y-4 pt-5 lg:pt-0">
        <Switch>
          <Match when={monthData() === "error"}>
            <Notice kind="error">
              Podujatia sa nepodarilo načítať. Skontrolujte pripojenie na
              internet a skúste to znova.
            </Notice>
            <SecondaryButton
              class="self-start"
              onClick={() => void load(view().month, true)}
            >
              Skúsiť znova
            </SecondaryButton>
          </Match>
          <Match when={monthData() === "loading"}>
            <div
              aria-hidden="true"
              class="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3"
            >
              <For each={[1, 2, 3]}>
                {() => (
                  <div
                    class={`bg-shuttle-white-dark h-72 animate-pulse
                    rounded-2xl`}
                  />
                )}
              </For>
            </div>
          </Match>
          <Match when={shown().length > 0}>
            <div class="flex min-h-12 items-center justify-between gap-x-3">
              <h3 class="text-lg font-semibold">
                <Show
                  when={selectedDate()}
                  fallback={`${monthTitle(view().month).split(" ")[0]}: ${countLabel(shown().length)}`}
                >
                  {(date) => dayHeading(date())}
                </Show>
              </h3>
              <Show when={selectedDate()}>
                <SecondaryButton
                  class="min-h-11 shrink-0 px-4 text-sm"
                  onClick={() => update({ day: null })}
                >
                  Celý {monthName(view().month)}
                </SecondaryButton>
              </Show>
            </div>
            <div class="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
              <For each={shown()}>
                {(event) => (
                  <EventCard
                    event={event}
                    typeLabel={typeLabel(event.type)}
                    today={today}
                  />
                )}
              </For>
            </div>
            <Show when={!selectedDate()}>
              <div
                class={`bg-shuttle-white-dark rounded-2xl px-4 py-3.5
                  text-center`}
              >
                <p class="font-medium">
                  Pre {monthName(view().month)} sú to všetky podujatia.
                </p>
                <Show when={filters().active > 0}>
                  <p class="text-sm">Zobrazené podľa zapnutých filtrov</p>
                </Show>
              </div>
            </Show>
          </Match>
          <Match when={true}>
            <div class="flex flex-col items-start gap-y-3 py-2">
              <p>
                <Show
                  when={filters().active > 0}
                  fallback={`V mesiaci ${monthName(view().month)} zatiaľ v kalendári nie sú žiadne podujatia.`}
                >
                  V tomto mesiaci výberu nič nezodpovedá. Zrušte niektorý filter
                  alebo prejdite na ďalší mesiac.
                </Show>
              </p>
              <Show when={filters().active > 0}>
                <SecondaryButton onClick={clearFilters}>
                  Zrušiť filtre
                </SecondaryButton>
              </Show>
            </div>
          </Match>
        </Switch>

        <p class="text-sm">
          Organizujete podujatie? Pošlite nám ho na{" "}
          <a
            href={`mailto:${props.contactEmail}?subject=${encodeURIComponent("Podujatie do kalendára")}`}
            class="text-vibrant-blue-dark underline"
          >
            {props.contactEmail}
          </a>{" "}
          a pridáme ho do kalendára.
        </p>
        <Show when={sessionStore.marker()?.role === "admin"}>
          <a
            href="/kalendar/pridat"
            class={`${LINK_BUTTON.primary} self-start`}
          >
            Pridať podujatie
          </a>
        </Show>
      </div>
    </div>
  );
};

export default Calendar;
