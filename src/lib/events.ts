import type { components } from "~/lib/api-types";
import {
  addDays,
  slovakDate,
  slovakInstant,
  slovakParts,
  weekdayOf,
} from "~/lib/slovak-time";

/**
 * Slovak wording of events, as the design shows them (plan §5.5): dates on the
 * cards and on the event page, who an event is for, the price.
 */

export type CalendarEvent = components["schemas"]["Event"];
export type AudienceGroup = CalendarEvent["audience"]["groups"][number];

export const MONTHS = [
  "január",
  "február",
  "marec",
  "apríl",
  "máj",
  "jún",
  "júl",
  "august",
  "september",
  "október",
  "november",
  "december",
];

/** "6. júla" */
const MONTHS_GENITIVE = [
  "januára",
  "februára",
  "marca",
  "apríla",
  "mája",
  "júna",
  "júla",
  "augusta",
  "septembra",
  "októbra",
  "novembra",
  "decembra",
];

export const WEEKDAYS = [
  "nedeľa",
  "pondelok",
  "utorok",
  "streda",
  "štvrtok",
  "piatok",
  "sobota",
];

export const WEEKDAYS_SHORT = ["ne", "po", "ut", "st", "št", "pi", "so"];

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const numbers = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return { year: year!, month: month!, day: day! };
};

/** "Júl 2027" */
export const monthTitle = (month: string) => {
  const { year, month: number } = numbers(`${month}-01`);
  return `${capitalize(MONTHS[number - 1]!)} ${year}`;
};

/** "júl" */
export const monthName = (month: string) =>
  MONTHS[numbers(`${month}-01`).month - 1]!;

/** "Utorok 13. júla" */
export const dayHeading = (isoDate: string) => {
  const { month, day } = numbers(isoDate);
  return `${capitalize(WEEKDAYS[weekdayOf(isoDate)]!)} ${day}. ${MONTHS_GENITIVE[month - 1]}`;
};

/** "13. júla, počet podujatí: 2", the design's label of a day. */
export const dayLabel = (isoDate: string, count: number) => {
  const { month, day } = numbers(isoDate);
  return `${day}. ${MONTHS_GENITIVE[month - 1]}, počet podujatí: ${count}`;
};

/** "1 podujatie", "3 podujatia", "5 podujatí" */
export const countLabel = (count: number) =>
  `${count} ${count === 1 ? "podujatie" : count >= 2 && count <= 4 ? "podujatia" : "podujatí"}`;

/** "8:00" */
export const clock = (date: Date) => {
  const { hour, minute } = slovakParts(date);
  return `${hour}:${String(minute).padStart(2, "0")}`;
};

/**
 * The Slovak days an event covers. The end is exclusive, so an event ending at
 * midnight does not reach into the next day; without an end it covers its day.
 */
export const eventDays = (
  event: Pick<CalendarEvent, "startsAt" | "endsAt">,
): { first: string; last: string } => {
  const start = new Date(event.startsAt);
  const first = slovakDate(start);
  const end = event.endsAt ? new Date(event.endsAt) : null;
  if (!end || end <= start) return { first, last: first };
  const last = slovakDate(new Date(end.getTime() - 1));
  return { first, last: last < first ? first : last };
};

/** Over when its end has passed; an event without an end, after its day. */
export const hasEnded = (
  event: Pick<CalendarEvent, "startsAt" | "endsAt">,
  now: Date,
) => {
  const end = event.endsAt
    ? new Date(event.endsAt)
    : slovakInstant(addDays(eventDays(event).first, 1));
  return end <= now;
};

const dayMonth = (isoDate: string) => {
  const { month, day } = numbers(isoDate);
  return `${day}. ${month}.`;
};

/** On the picture of a card: "ut 6. 7.", "12. – 16. 7.", "30. 7. – 2. 8." */
export const cardDate = (event: Pick<CalendarEvent, "startsAt" | "endsAt">) => {
  const { first, last } = eventDays(event);
  if (first === last) {
    return `${WEEKDAYS_SHORT[weekdayOf(first)]} ${dayMonth(first)}`;
  }
  const a = numbers(first);
  const b = numbers(last);
  return a.month === b.month && a.year === b.year
    ? `${a.day}. – ${dayMonth(last)}`
    : `${dayMonth(first)} – ${dayMonth(last)}`;
};

const minutesOfDay = (date: Date) => {
  const { hour, minute } = slovakParts(date);
  return hour * 60 + minute;
};

/** "6. júla 2027", or without the year; the day stays with its month. */
const longDate = (isoDate: string, withYear = true) => {
  const { year, month, day } = numbers(isoDate);
  return `${day}.\u00a0${MONTHS_GENITIVE[month - 1]}${withYear ? ` ${year}` : ""}`;
};

/** "18:00 – 19:30", kept on one line. */
const hours = (start: Date, end: Date) =>
  `${clock(start)}\u00a0–\u00a0${clock(end)}`;

/**
 * "Kedy" on the event page: "utorok 6. júla 2027, 18:00 – 19:30",
 * "12. – 16. júla 2027, 8:00 – 16:00", "19. – 23. júla 2027".
 */
export const whenLong = (
  event: Pick<CalendarEvent, "startsAt" | "endsAt" | "allDay">,
) => {
  const { first, last } = eventDays(event);
  const start = new Date(event.startsAt);
  const end = event.endsAt ? new Date(event.endsAt) : null;
  if (first === last) {
    const date = `${WEEKDAYS[weekdayOf(first)]} ${longDate(first)}`;
    if (event.allDay) return date;
    return end && end > start
      ? `${date}, ${hours(start, end)}`
      : `${date}, ${clock(start)}`;
  }
  const a = numbers(first);
  const b = numbers(last);
  const range =
    a.year !== b.year
      ? `${longDate(first)} – ${longDate(last)}`
      : a.month !== b.month
        ? `${longDate(first, false)} – ${longDate(last)}`
        : `${a.day}. – ${longDate(last)}`;
  if (event.allDay || !end) return range;
  // Daily hours read naturally only when the day ends later than it starts.
  return minutesOfDay(end) > minutesOfDay(start)
    ? `${range}, ${hours(start, end)}`
    : `${longDate(first)}, ${clock(start)} – ${longDate(last)}, ${clock(end)}`;
};

/** "Senec", "Online", "Senec a online" */
export const placeShort = (
  event: Pick<CalendarEvent, "location" | "online">,
) => {
  const town = event.location?.town;
  if (town && event.online) return `${town} a online`;
  return town ?? (event.online ? "Online" : "");
};

/** "Prihlášky do 31. 5." while registration is open. */
export const deadlineShort = (deadline: string | null, today: string) =>
  deadline && deadline >= today ? `Prihlášky do ${dayMonth(deadline)}` : null;

/** "do 31. mája" */
export const deadlineLong = (deadline: string) =>
  `do ${longDate(deadline, false)}`;

/** First line under a card's title: "Senec · Prihlášky do 31. 5.", "Online · 18:00". */
export const cardPlaceLine = (event: CalendarEvent, today: string) => {
  const { first, last } = eventDays(event);
  return [
    placeShort(event),
    first === last && !event.allDay ? clock(new Date(event.startsAt)) : null,
    deadlineShort(event.registration.deadline, today),
  ]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
};

const yearsWord = (upper: number) =>
  upper === 1 ? "rok" : upper >= 2 && upper <= 4 ? "roky" : "rokov";

/** "6 – 12 rokov", "1 – 3 roky", "od 6 rokov", "do 1 roka" */
export const ageRange = (from: number | null, to: number | null) => {
  if (from !== null && to !== null) {
    return from === to
      ? `${from} ${yearsWord(from)}`
      : `${from} – ${to} ${yearsWord(to)}`;
  }
  if (from !== null) return `od ${from} ${from === 1 ? "roka" : "rokov"}`;
  if (to !== null) return `do ${to} ${to === 1 ? "roka" : "rokov"}`;
  return null;
};

/** "Pre koho" in the facts, and the card's "Pre …" form. */
export const AUDIENCE: Record<AudienceGroup, { facts: string; card: string }> =
  {
    children: { facts: "deti", card: "deti" },
    parents: { facts: "rodičia", card: "rodičov" },
    families: { facts: "celé rodiny", card: "celé rodiny" },
    adults: { facts: "dospelí s autizmom", card: "dospelých s autizmom" },
    professionals: { facts: "odborníci", card: "odborníkov" },
  };

export const AUDIENCE_GROUPS = Object.keys(AUDIENCE) as AudienceGroup[];

const joinAnd = (parts: string[]) =>
  parts.length <= 1
    ? (parts[0] ?? "")
    : `${parts.slice(0, -1).join(", ")} a ${parts.at(-1)}`;

const audienceParts = (
  audience: CalendarEvent["audience"],
  form: "facts" | "card",
) =>
  audience.groups.map((group) => {
    const word = AUDIENCE[group][form];
    const ages =
      group === "children" ? ageRange(audience.ageFrom, audience.ageTo) : null;
    return ages ? `${word} ${ages}` : word;
  });

/** "Pre deti 6 – 12 rokov a rodičov" */
export const audienceCard = (audience: CalendarEvent["audience"]) => {
  const parts = audienceParts(audience, "card");
  return parts.length > 0 ? `Pre ${joinAnd(parts)}` : "";
};

/** "Deti 6 – 12 rokov a rodičia", or the author's own note. */
export const audienceFacts = (audience: CalendarEvent["audience"]) =>
  audience.note ?? capitalize(joinAnd(audienceParts(audience, "facts")));

export const priceLabel = (price: CalendarEvent["price"]) =>
  price.free ? "Zadarmo" : (price.text ?? "");

/** Second line under a card's title: "Pre deti 6 – 12 rokov · 120 €". */
export const cardAudienceLine = (event: CalendarEvent) =>
  [audienceCard(event.audience), priceLabel(event.price)]
    .filter(Boolean)
    .join(" · ");
