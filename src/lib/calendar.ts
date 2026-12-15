import type { Onboarding } from "~/content/schemas";
import { eventDays, hasEnded, type CalendarEvent } from "~/lib/events";
import { addDays, addMonths, daysInMonth, weekdayOf } from "~/lib/slovak-time";

/**
 * The month view of the design (plan §5.5): which events a visitor sees, the
 * month grid with its marks, and the view's state in the address.
 */

/** How far ahead the calendar goes, in months after the current one. */
export const MONTHS_AHEAD = 18;

// ----- filters -----

export type Form = "online" | "osobne";

export interface Filters {
  /** Type keys without the namespace, e.g. `camp`; none means all. */
  types: string[];
  /** None means both. */
  forms: Form[];
  free: boolean;
}

/** What the questionnaire's answers ask for; empty arrays narrow nothing. */
export interface AnswerFilter {
  /** County codes `1`–`8`. */
  regions: string[];
  /** Age ranges in years; `to` null means and older. */
  ages: { from: number; to: number | null }[];
}

export const typeKey = (tag: string) => tag.replace(/^event:/, "");

const matchesForm = (event: CalendarEvent, forms: Form[]) =>
  forms.length === 0 ||
  (forms.includes("online") && event.online) ||
  (forms.includes("osobne") && Boolean(event.location?.town));

const matchesAnswers = (event: CalendarEvent, answers: AnswerFilter) => {
  const inRegion =
    answers.regions.length === 0 ||
    event.online ||
    answers.regions.includes(event.location?.countyCode ?? "");
  const { ageFrom, ageTo } = event.audience;
  const forAge =
    answers.ages.length === 0 ||
    (ageFrom === null && ageTo === null) ||
    answers.ages.some(
      (group) =>
        (ageTo ?? Infinity) >= group.from &&
        (ageFrom ?? 0) <= (group.to ?? Infinity),
    );
  return inRegion && forAge;
};

/** The events of a list that pass the filters and have not ended. */
export const visibleEvents = (
  events: CalendarEvent[],
  filters: Filters,
  answers: AnswerFilter | null,
  now: Date,
) =>
  events.filter(
    (event) =>
      !hasEnded(event, now) &&
      (filters.types.length === 0 ||
        filters.types.includes(typeKey(event.type))) &&
      matchesForm(event, filters.forms) &&
      (!filters.free || event.price.free) &&
      (!answers || matchesAnswers(event, answers)),
  );

/** The answers' tags as a filter: `region:5`, `age:7-10`, `age:16+`. */
export const answerFilter = (tags: string[]): AnswerFilter => {
  const regions: string[] = [];
  const ages: AnswerFilter["ages"] = [];
  for (const tag of tags) {
    const region = /^region:([1-8])$/.exec(tag);
    if (region) regions.push(region[1]!);
    const age = /^age:(\d+)(?:-(\d+)|\+)$/.exec(tag);
    if (age)
      ages.push({ from: Number(age[1]), to: age[2] ? Number(age[2]) : null });
  }
  return { regions, ages };
};

/** Questions whose answers the calendar can use. */
export const calendarQuestions = (questions: Onboarding["questions"]) =>
  questions.filter((question) =>
    question.options.some((option) =>
      option.tags.some((tag) => /^(region|age):/.test(tag)),
    ),
  );

// ----- the month grid -----

export interface DayCell {
  date: string;
  day: number;
  isPast: boolean;
  isToday: boolean;
  /** Events on this day, in the order of the list. */
  events: CalendarEvent[];
  /** Types of the events of several days, one mark per type. */
  bars: string[];
  /** Types of the events of one day, one mark per type. */
  dots: string[];
}

export interface MonthGrid {
  /** Empty cells before the 1st; weeks start on Monday. */
  leading: number;
  days: DayCell[];
}

export const buildGrid = (
  month: string,
  events: CalendarEvent[],
  today: string,
): MonthGrid => {
  const first = `${month}-01`;
  const leading = (weekdayOf(first) + 6) % 7;
  const spans = events.map((event) => ({ event, ...eventDays(event) }));
  const days: DayCell[] = [];
  for (let n = 1; n <= daysInMonth(month); n++) {
    const date = addDays(first, n - 1);
    const isPast = date < today;
    const onDay = isPast
      ? []
      : spans.filter((span) => span.first <= date && date <= span.last);
    const bars = new Set<string>();
    const dots = new Set<string>();
    for (const span of onDay) {
      (span.first === span.last ? dots : bars).add(typeKey(span.event.type));
    }
    days.push({
      date,
      day: n,
      isPast,
      isToday: date === today,
      events: onDay.map((span) => span.event),
      bars: [...bars],
      dots: [...dots],
    });
  }
  return { leading, days };
};

/** Events running on `date`. */
export const eventsOn = (events: CalendarEvent[], date: string) =>
  events.filter((event) => {
    const { first, last } = eventDays(event);
    return first <= date && date <= last;
  });

// ----- months and the address -----

export const monthRange = (month: string) => ({
  from: `${month}-01`,
  to: `${month}-${String(daysInMonth(month)).padStart(2, "0")}`,
});

export const firstMonth = (today: string) => today.slice(0, 7);
export const lastMonth = (today: string) =>
  addMonths(firstMonth(today), MONTHS_AHEAD);

export interface ViewState extends Filters {
  month: string;
  /** Chosen day of the month, or null for the whole month. */
  day: number | null;
}

const FORMS: Form[] = ["online", "osobne"];

/** `?mesiac=2027-07&den=13&typ=camp,webinar&forma=online&cena=zadarmo` */
export const parseView = (
  search: string,
  today: string,
  knownTypes: string[],
): ViewState => {
  const params = new URLSearchParams(search);
  const list = (name: string) =>
    (params.get(name) ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
  const requested = params.get("mesiac") ?? "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(requested)
    ? requested < firstMonth(today)
      ? firstMonth(today)
      : requested > lastMonth(today)
        ? lastMonth(today)
        : requested
    : firstMonth(today);
  const day = Number(params.get("den"));
  return {
    month,
    day:
      Number.isInteger(day) && day >= 1 && day <= daysInMonth(month)
        ? day
        : null,
    types: list("typ").filter((type) => knownTypes.includes(type)),
    forms: list("forma").filter((form): form is Form =>
      FORMS.includes(form as Form),
    ),
    free: params.get("cena") === "zadarmo",
  };
};

export const serializeView = (state: ViewState, today: string) => {
  const params = new URLSearchParams();
  if (state.month !== firstMonth(today)) params.set("mesiac", state.month);
  if (state.day !== null) params.set("den", String(state.day));
  if (state.types.length > 0) params.set("typ", state.types.join(","));
  if (state.forms.length > 0) params.set("forma", state.forms.join(","));
  if (state.free) params.set("cena", "zadarmo");
  const query = params.toString().replace(/%2C/g, ",");
  return query ? `?${query}` : "";
};

/** Filters switched on, as "Ukázať kalendár a filtre (3)" counts them. */
export const activeFilters = (state: Filters, questionnaireOn: boolean) =>
  (questionnaireOn ? 1 : 0) +
  state.types.length +
  state.forms.length +
  (state.free ? 1 : 0);
