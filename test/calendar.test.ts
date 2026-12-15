import { describe, expect, it } from "vitest";
import type { Onboarding } from "~/content/schemas";
import {
  activeFilters,
  answerFilter,
  buildGrid,
  calendarQuestions,
  eventsOn,
  parseView,
  serializeView,
  visibleEvents,
} from "~/lib/calendar";
import { illustrationFor } from "~/lib/event-types";
import {
  checkForm,
  emptyForm,
  fieldOfIssue,
  formFromEvent,
  inputFromForm,
} from "~/lib/event-form";
import { slovakInstant } from "~/lib/slovak-time";
import { toSyncPayload } from "~/scripts/sync-tags";
import { answersFromTags } from "~/stores/answers";
import { sample } from "./sample-events";

const TYPES = [
  "camp",
  "webinar",
  "support-group",
  "workshop",
  "themed",
  "other",
];
const NOW = slovakInstant("2027-07-01", 9);

const at = (date: string, hour = 0) => slovakInstant(date, hour).toISOString();

const camp = sample({
  id: 2,
  type: "event:camp",
  online: false,
  location: { name: null, address: null, town: "Senec", countyCode: "1" },
  startsAt: at("2027-07-12", 8),
  endsAt: at("2027-07-16", 16),
  audience: { groups: ["children"], ageFrom: 6, ageTo: 12, note: null },
  price: { free: false, text: "120 €" },
});
const group = sample({
  id: 3,
  type: "event:support-group",
  startsAt: at("2027-07-13", 19),
  endsAt: null,
});
const kosice = sample({
  id: 4,
  type: "event:support-group",
  online: false,
  location: { name: null, address: null, town: "Košice", countyCode: "8" },
  startsAt: at("2027-07-29", 17),
  endsAt: null,
});
const webinar = sample(); // online, 6. 7., for parents, free
const EVENTS = [webinar, camp, group, kosice];
const NO_FILTERS = { types: [], forms: [], free: false };

describe("which events show", () => {
  it("filters by type, form and price", () => {
    const ids = (filters: Parameters<typeof visibleEvents>[1]) =>
      visibleEvents(EVENTS, filters, null, NOW).map((event) => event.id);
    expect(ids(NO_FILTERS)).toEqual([1, 2, 3, 4]);
    expect(ids({ ...NO_FILTERS, types: ["camp", "support-group"] })).toEqual([
      2, 3, 4,
    ]);
    expect(ids({ ...NO_FILTERS, forms: ["osobne"] })).toEqual([2, 4]);
    expect(ids({ ...NO_FILTERS, forms: ["online", "osobne"] })).toEqual([
      1, 2, 3, 4,
    ]);
    expect(ids({ ...NO_FILTERS, free: true })).toEqual([1, 3, 4]);
  });

  it("matches the questionnaire's region and ages, keeping online events", () => {
    const answers = answerFilter(["region:1", "age:4-6", "age:16+"]);
    expect(answers).toEqual({
      regions: ["1"],
      ages: [
        { from: 4, to: 6 },
        { from: 16, to: null },
      ],
    });
    const ids = visibleEvents(EVENTS, NO_FILTERS, answers, NOW).map(
      (event) => event.id,
    );
    // Košice is another region; the camp (6–12) touches 4–6; online ones stay.
    expect(ids).toEqual([1, 2, 3]);
    expect(
      visibleEvents(EVENTS, NO_FILTERS, answerFilter(["age:0-3"]), NOW).map(
        (event) => event.id,
      ),
    ).toEqual([1, 3, 4]);
  });

  it("hides events that have ended", () => {
    expect(
      visibleEvents(EVENTS, NO_FILTERS, null, slovakInstant("2027-07-14")).map(
        (event) => event.id,
      ),
    ).toEqual([2, 4]);
  });
});

describe("the month grid", () => {
  it("starts weeks on Monday and marks events by type", () => {
    const grid = buildGrid("2027-07", EVENTS, "2027-07-01");
    expect(grid.leading).toBe(3); // 1 July 2027 is a Thursday.
    expect(grid.days).toHaveLength(31);
    const day = (n: number) => grid.days[n - 1]!;
    expect(day(6)).toMatchObject({ bars: [], dots: ["webinar"] });
    expect(day(13)).toMatchObject({ bars: ["camp"], dots: ["support-group"] });
    expect(day(13).events.map((event) => event.id)).toEqual([2, 3]);
    expect(day(17)).toMatchObject({ bars: [], dots: [], events: [] });
    expect(day(1)).toMatchObject({ isToday: true, isPast: false });
  });

  it("merges marks of one type", () => {
    const second = { ...group, id: 9, startsAt: at("2027-07-13", 10) };
    expect(
      buildGrid("2027-07", [group, second], "2027-07-01").days[12]!.dots,
    ).toEqual(["support-group"]);
  });

  it("leaves past days without marks", () => {
    const grid = buildGrid("2027-07", EVENTS, "2027-07-14");
    expect(grid.days[12]).toMatchObject({ isPast: true, events: [], bars: [] });
    expect(grid.days[13]!.bars).toEqual(["camp"]);
  });

  it("lists the events of a chosen day", () => {
    expect(eventsOn(EVENTS, "2027-07-13").map((event) => event.id)).toEqual([
      2, 3,
    ]);
  });
});

describe("the view in the address", () => {
  it("reads and writes month, day and filters", () => {
    const view = parseView(
      "?mesiac=2027-08&den=13&typ=camp,dance&forma=online,x&cena=zadarmo",
      "2027-07-01",
      TYPES,
    );
    expect(view).toEqual({
      month: "2027-08",
      day: 13,
      types: ["camp"],
      forms: ["online"],
      free: true,
    });
    expect(serializeView(view, "2027-07-01")).toBe(
      "?mesiac=2027-08&den=13&typ=camp&forma=online&cena=zadarmo",
    );
    expect(
      serializeView(
        { month: "2027-07", day: null, ...NO_FILTERS },
        "2027-07-01",
      ),
    ).toBe("");
    expect(activeFilters(view, true)).toBe(4);
  });

  it("keeps the month between now and 18 months ahead", () => {
    expect(parseView("?mesiac=2020-01", "2027-07-01", TYPES).month).toBe(
      "2027-07",
    );
    expect(parseView("?mesiac=2099-01", "2027-07-01", TYPES).month).toBe(
      "2029-01",
    );
    expect(
      parseView("?mesiac=zajtra&den=40", "2027-07-01", TYPES),
    ).toMatchObject({ month: "2027-07", day: null });
  });
});

describe("the questionnaire", () => {
  const questions: Onboarding["questions"] = [
    {
      key: "region",
      title: "Kraj?",
      type: "single",
      options: [
        { label: "BA", tags: ["region:1"] },
        { label: "KE", tags: ["region:8"] },
      ],
    },
    {
      key: "age",
      title: "Vek?",
      type: "multi",
      options: [
        { label: "0–3", tags: ["age:0-3"] },
        { label: "4–6", tags: ["age:4-6"] },
      ],
    },
    {
      key: "situation",
      title: "Čo riešite?",
      type: "multi",
      options: [{ label: "Škola", tags: ["situation:school"] }],
    },
  ];

  it("uses only questions the calendar can match", () => {
    expect(
      calendarQuestions(questions).map((question) => question.key),
    ).toEqual(["region", "age"]);
  });

  it("recovers answers from the tags of a profile", () => {
    expect(
      answersFromTags(questions, ["region:8", "age:0-3", "age:4-6", "other:x"]),
    ).toEqual({
      region: ["region:8"],
      age: ["age:0-3", "age:4-6"],
    });
  });
});

describe("event pictures", () => {
  it("draws an illustration by type when there is no picture", () => {
    expect(illustrationFor(camp)).toBe("camp");
    expect(illustrationFor({ ...camp, id: 3 })).toBe("lake");
    expect(illustrationFor(group)).toBe("grid");
    expect(illustrationFor(kosice)).toBe("circle");
    expect(illustrationFor({ ...webinar, type: "event:dance" })).toBe("other");
  });
});

describe("the event form", () => {
  it("turns Slovak dates and times into the API's instants", () => {
    const form = {
      ...emptyForm(),
      type: "event:camp",
      title: " Denný tábor ",
      startDate: "2027-07-12",
      startTime: "08:00",
      endDate: "2027-07-16",
      endTime: "16:00",
      town: "Senec",
      countyCode: "1",
      audience: ["children" as const],
      ageFrom: "6",
      ageTo: "12",
      free: false,
      priceText: "120 €",
      goodToKnow: "Najviac 10 detí\n\n Tichá miestnosť ",
      organizerName: "Vzorové centrum",
      url: "https://example.org",
    };
    expect(checkForm(form)).toEqual([]);
    const input = inputFromForm(form);
    expect(input).toMatchObject({
      title: "Denný tábor",
      startsAt: "2027-07-12T06:00:00.000Z",
      endsAt: "2027-07-16T14:00:00.000Z",
      location: { town: "Senec", countyCode: "1", name: null },
      audience: { groups: ["children"], ageFrom: 6, ageTo: 12 },
      price: { free: false, text: "120 €" },
      goodToKnow: ["Najviac 10 detí", "Tichá miestnosť"],
    });
    expect(
      inputFromForm({
        ...form,
        allDay: true,
        startDate: "2027-07-19",
        endDate: "2027-07-23",
      }),
    ).toMatchObject({
      startsAt: "2027-07-18T22:00:00.000Z",
      endsAt: "2027-07-23T22:00:00.000Z",
    });
  });

  it("finds what is missing before sending", () => {
    expect(checkForm(emptyForm())).toEqual([
      "type",
      "title",
      "startDate",
      "town",
      "countyCode",
      "audience",
      "organizerName",
      "url",
    ]);
    expect(checkForm({ ...emptyForm(), phone: "0900" })).toContain("consent");
    expect(checkForm({ ...emptyForm(), inPerson: false })).toContain("place");
  });

  it("puts the API's issues next to the right fields", () => {
    expect(fieldOfIssue(["location", "countyCode"])).toBe("countyCode");
    expect(fieldOfIssue(["audience", "ageTo"])).toBe("ages");
    expect(fieldOfIssue(["contactConsent"])).toBe("consent");
    expect(fieldOfIssue(["whatever"])).toBeUndefined();
  });

  it("fills itself from a stored event and gives the same input back", () => {
    const stored = {
      ...camp,
      pictureId: null,
      organizer: { name: "OZ", email: "a@b.sk", phone: null },
    };
    const form = formFromEvent(stored);
    expect(form).toMatchObject({
      startDate: "2027-07-12",
      startTime: "08:00",
      endDate: "2027-07-16",
      endTime: "16:00",
      consent: true,
    });
    expect(inputFromForm(form)).toMatchObject({
      startsAt: camp.startsAt,
      endsAt: camp.endsAt,
    });
  });
});

describe("the tag sync", () => {
  it("sends every tag with its namespace and order", () => {
    expect(
      toSyncPayload({
        namespaces: [
          {
            key: "event",
            label: "Typ",
            tags: [
              { key: "event:camp", label: "Tábor" },
              { key: "event:webinar", label: "Webinár" },
            ],
          },
          {
            key: "age",
            label: "Vek",
            tags: [{ key: "age:16+", label: "16 a viac" }],
          },
        ],
      }),
    ).toEqual([
      { key: "event:camp", namespace: "event", label: "Tábor", sortOrder: 1 },
      {
        key: "event:webinar",
        namespace: "event",
        label: "Webinár",
        sortOrder: 2,
      },
      { key: "age:16+", namespace: "age", label: "16 a viac", sortOrder: 1 },
    ]);
  });
});
