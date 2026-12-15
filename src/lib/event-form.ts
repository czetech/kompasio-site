import type { components } from "~/lib/api-types";
import {
  clock,
  eventDays,
  type AudienceGroup,
  type CalendarEvent,
} from "~/lib/events";
import { addDays, slovakDate, slovakInstant } from "~/lib/slovak-time";

/**
 * The event form's fields as typed, and their conversion to and from the API
 * (plan §5.3). Dates and times are Slovak; the API gets instants.
 */

export type EventInput = components["schemas"]["EventInput"];

export interface EventFormState {
  type: string;
  title: string;
  description: string;
  pictureId: string | null;
  allDay: boolean;
  startDate: string;
  startTime: string;
  /** Last day; empty for one day. */
  endDate: string;
  endTime: string;
  inPerson: boolean;
  online: boolean;
  town: string;
  countyCode: string;
  venue: string;
  address: string;
  audience: AudienceGroup[];
  ageFrom: string;
  ageTo: string;
  audienceNote: string;
  free: boolean;
  priceText: string;
  deadline: string;
  registrationNote: string;
  /** One point per line. */
  goodToKnow: string;
  ledBy: string;
  organizerName: string;
  url: string;
  email: string;
  phone: string;
  consent: boolean;
}

export const emptyForm = (): EventFormState => ({
  type: "",
  title: "",
  description: "",
  pictureId: null,
  allDay: false,
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  inPerson: true,
  online: false,
  town: "",
  countyCode: "",
  venue: "",
  address: "",
  audience: [],
  ageFrom: "",
  ageTo: "",
  audienceNote: "",
  free: true,
  priceText: "",
  deadline: "",
  registrationNote: "",
  goodToKnow: "",
  ledBy: "",
  organizerName: "",
  url: "",
  email: "",
  phone: "",
  consent: false,
});

/** "08:00" for a time field. */
const timeValue = (date: Date) => clock(date).padStart(5, "0");

export const formFromEvent = (
  event: CalendarEvent & { pictureId: string | null },
): EventFormState => {
  const start = new Date(event.startsAt);
  const end = event.endsAt ? new Date(event.endsAt) : null;
  const { first, last } = eventDays(event);
  return {
    ...emptyForm(),
    type: event.type,
    title: event.title,
    description: event.description,
    pictureId: event.pictureId,
    allDay: event.allDay,
    startDate: first,
    startTime: event.allDay ? "" : timeValue(start),
    endDate: event.allDay
      ? last === first
        ? ""
        : last
      : end && slovakDate(end) !== first
        ? slovakDate(end)
        : "",
    endTime: !event.allDay && end ? timeValue(end) : "",
    inPerson: Boolean(event.location?.town),
    online: event.online,
    town: event.location?.town ?? "",
    countyCode: event.location?.countyCode ?? "",
    venue: event.location?.name ?? "",
    address: event.location?.address ?? "",
    audience: [...event.audience.groups],
    ageFrom: event.audience.ageFrom?.toString() ?? "",
    ageTo: event.audience.ageTo?.toString() ?? "",
    audienceNote: event.audience.note ?? "",
    free: event.price.free,
    priceText: event.price.text ?? "",
    deadline: event.registration.deadline ?? "",
    registrationNote: event.registration.note ?? "",
    goodToKnow: event.goodToKnow.join("\n"),
    ledBy: event.ledBy ?? "",
    organizerName: event.organizer.name,
    url: event.url ?? "",
    email: event.organizer.email ?? "",
    phone: event.organizer.phone ?? "",
    consent: Boolean(event.organizer.email || event.organizer.phone),
  };
};

const hoursMinutes = (time: string): [number, number] => {
  const [hour, minute] = time.split(":").map(Number);
  return [hour ?? 0, minute ?? 0];
};

const orNull = (value: string) => value.trim() || null;
const ageOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value);

/** The instants of the form's dates and times, Slovak time. */
export const formTimes = (form: EventFormState) => {
  const startsAt = form.allDay
    ? slovakInstant(form.startDate)
    : slovakInstant(form.startDate, ...hoursMinutes(form.startTime));
  let endsAt: Date | null = null;
  if (form.allDay) {
    endsAt = slovakInstant(addDays(form.endDate || form.startDate, 1));
  } else if (form.endTime) {
    endsAt = slovakInstant(
      form.endDate || form.startDate,
      ...hoursMinutes(form.endTime),
    );
  } else if (form.endDate && form.endDate !== form.startDate) {
    endsAt = slovakInstant(addDays(form.endDate, 1));
  }
  return { startsAt, endsAt };
};

export const inputFromForm = (form: EventFormState): EventInput => {
  const { startsAt, endsAt } = formTimes(form);
  const children = form.audience.includes("children");
  return {
    type: form.type,
    title: form.title.trim(),
    description: form.description.trim(),
    startsAt: startsAt.toISOString(),
    endsAt: endsAt?.toISOString() ?? null,
    allDay: form.allDay,
    online: form.online,
    location: form.inPerson
      ? {
          name: orNull(form.venue),
          address: orNull(form.address),
          town: orNull(form.town),
          countyCode:
            (orNull(form.countyCode) as NonNullable<
              EventInput["location"]
            >["countyCode"]) ?? null,
        }
      : null,
    audience: {
      groups: form.audience,
      ageFrom: children ? ageOrNull(form.ageFrom) : null,
      ageTo: children ? ageOrNull(form.ageTo) : null,
      note: orNull(form.audienceNote),
    },
    price: { free: form.free, text: form.free ? null : orNull(form.priceText) },
    registration: {
      deadline: orNull(form.deadline),
      note: orNull(form.registrationNote),
    },
    goodToKnow: form.goodToKnow
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    ledBy: orNull(form.ledBy),
    organizer: {
      name: form.organizerName.trim(),
      email: orNull(form.email),
      phone: orNull(form.phone),
    },
    url: orNull(form.url),
    pictureId: form.pictureId,
    contactConsent: form.consent,
  };
};

/** Field names of the form, for messages. */
export type FieldName =
  | "type"
  | "title"
  | "description"
  | "picture"
  | "startDate"
  | "endDate"
  | "town"
  | "countyCode"
  | "place"
  | "audience"
  | "ages"
  | "priceText"
  | "deadline"
  | "goodToKnow"
  | "organizerName"
  | "url"
  | "email"
  | "consent";

export const FIELD_MESSAGES: Record<FieldName, string> = {
  type: "Vyberte typ podujatia.",
  title: "Názov musí mať 5 až 120 znakov.",
  description: "Popis môže mať najviac 4 000 znakov.",
  picture: "Obrázok sa nenašiel. Nahrajte ho, prosím, znova.",
  startDate:
    "Vyplňte dátum a čas začiatku. Podujatie môže začať najviac 18 mesiacov dopredu.",
  endDate: "Koniec musí byť po začiatku a podujatie môže trvať najviac 31 dní.",
  town: "Napíšte obec alebo mesto, kde sa podujatie koná.",
  countyCode: "Vyberte kraj.",
  place: "Vyberte, či sa podujatie koná osobne, online, alebo oboje.",
  audience: "Vyberte, pre koho je podujatie.",
  ages: "Skontrolujte vek: „od“ nesmie byť viac ako „do“.",
  priceText: "Napíšte cenu, napríklad „120 €“.",
  deadline: "Termín prihlášok musí byť najneskôr v posledný deň podujatia.",
  goodToKnow: "Najviac 6 bodov, každý najviac 80 znakov.",
  organizerName: "Napíšte, kto podujatie organizuje.",
  url: "Uveďte odkaz na stránku organizátora, e-mail alebo telefón.",
  email: "Skontrolujte e-mailovú adresu.",
  consent: "Potvrďte, že kontakt na organizátora môžeme zverejniť.",
};

/** The field an issue of the API belongs to. */
export const fieldOfIssue = (
  path: (string | number)[],
): FieldName | undefined => {
  const [first, second] = path;
  switch (first) {
    case "type":
    case "title":
    case "description":
    case "url":
      return first;
    case "pictureId":
      return "picture";
    case "startsAt":
      return "startDate";
    case "endsAt":
      return "endDate";
    case "location":
      return second === "countyCode" ? "countyCode" : "town";
    case "audience":
      return second === "groups" ? "audience" : "ages";
    case "price":
      return "priceText";
    case "registration":
      return "deadline";
    case "goodToKnow":
      return "goodToKnow";
    case "organizer":
      return second === "email"
        ? "email"
        : second === "name"
          ? "organizerName"
          : "url";
    case "contactConsent":
      return "consent";
    default:
      return undefined;
  }
};

/** Checks before sending; the API checks again. */
export const checkForm = (form: EventFormState): FieldName[] => {
  const problems: FieldName[] = [];
  const title = form.title.trim();
  if (!form.type) problems.push("type");
  if (title.length < 5 || title.length > 120) problems.push("title");
  if (!form.startDate || (!form.allDay && !form.startTime))
    problems.push("startDate");
  else if (form.endDate || form.endTime) {
    const { startsAt, endsAt } = formTimes(form);
    if (endsAt && endsAt < startsAt) problems.push("endDate");
  }
  if (!form.inPerson && !form.online) problems.push("place");
  if (form.inPerson && !form.town.trim()) problems.push("town");
  if (form.inPerson && !form.countyCode) problems.push("countyCode");
  if (form.audience.length === 0) problems.push("audience");
  const from = ageOrNull(form.ageFrom);
  const to = ageOrNull(form.ageTo);
  if (
    form.audience.includes("children") &&
    from !== null &&
    to !== null &&
    from > to
  ) {
    problems.push("ages");
  }
  if (!form.free && !form.priceText.trim()) problems.push("priceText");
  const points = form.goodToKnow
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (points.length > 6 || points.some((point) => point.length > 80)) {
    problems.push("goodToKnow");
  }
  if (!form.organizerName.trim()) problems.push("organizerName");
  if (!form.url.trim() && !form.email.trim() && !form.phone.trim())
    problems.push("url");
  if ((form.email.trim() || form.phone.trim()) && !form.consent)
    problems.push("consent");
  return problems;
};
