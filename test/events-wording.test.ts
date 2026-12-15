import { describe, expect, it } from "vitest";
import {
  ageRange,
  audienceCard,
  audienceFacts,
  cardDate,
  cardPlaceLine,
  countLabel,
  dayHeading,
  dayLabel,
  eventDays,
  hasEnded,
  monthTitle,
  placeShort,
  whenLong,
  type CalendarEvent,
} from "~/lib/events";
import { linkify, paragraphs } from "~/lib/linkify";
import { slovakInstant } from "~/lib/slovak-time";
import { sample } from "./sample-events";

const camp = sample({
  type: "event:camp",
  online: false,
  location: { name: null, address: null, town: "Senec", countyCode: "1" },
  startsAt: slovakInstant("2027-07-12", 8).toISOString(),
  endsAt: slovakInstant("2027-07-16", 16).toISOString(),
  audience: { groups: ["children"], ageFrom: 6, ageTo: 12, note: null },
  price: { free: false, text: "120 €" },
  registration: { deadline: "2027-05-31", note: null },
});

const mountains = sample({
  allDay: true,
  startsAt: slovakInstant("2027-07-19").toISOString(),
  endsAt: slovakInstant("2027-07-24").toISOString(),
});

describe("dates of events", () => {
  it("writes the dates of the design", () => {
    expect(cardDate(sample())).toBe("ut 6. 7.");
    expect(cardDate(camp)).toBe("12. – 16. 7.");
    expect(cardDate(mountains)).toBe("19. – 23. 7.");
    expect(
      cardDate(
        sample({
          startsAt: slovakInstant("2027-07-30").toISOString(),
          endsAt: slovakInstant("2027-08-03").toISOString(),
          allDay: true,
        }),
      ),
    ).toBe("30. 7. – 2. 8.");
  });

  it('writes "Kedy" of the event page', () => {
    // The hours, and the day with its month, stay on one line.
    expect(whenLong(sample())).toBe("utorok 6. júla 2027, 18:00 – 19:30");
    const when = (event: CalendarEvent) => whenLong(event).replaceAll(" ", " ");
    expect(when(sample({ endsAt: null }))).toBe("utorok 6. júla 2027, 18:00");
    expect(when(camp)).toBe("12. – 16. júla 2027, 8:00 – 16:00");
    expect(when(mountains)).toBe("19. – 23. júla 2027");
    expect(
      when(
        sample({
          allDay: true,
          startsAt: slovakInstant("2027-07-24").toISOString(),
          endsAt: slovakInstant("2027-07-25").toISOString(),
        }),
      ),
    ).toBe("sobota 24. júla 2027");
    expect(
      when(
        sample({
          startsAt: slovakInstant("2027-07-30", 18).toISOString(),
          endsAt: slovakInstant("2027-08-01", 12).toISOString(),
        }),
      ),
    ).toBe("30. júla 2027, 18:00 – 1. augusta 2027, 12:00");
    expect(
      when(
        sample({
          allDay: true,
          startsAt: slovakInstant("2027-12-30").toISOString(),
          endsAt: slovakInstant("2028-01-03").toISOString(),
        }),
      ),
    ).toBe("30. decembra 2027 – 2. januára 2028");
  });

  it("does not let an event ending at midnight reach into the next day", () => {
    const evening = sample({
      endsAt: slovakInstant("2027-07-07").toISOString(),
    });
    expect(eventDays(evening)).toEqual({
      first: "2027-07-06",
      last: "2027-07-06",
    });
  });

  it("knows when an event is over", () => {
    expect(hasEnded(sample(), slovakInstant("2027-07-06", 19))).toBe(false);
    expect(hasEnded(sample(), slovakInstant("2027-07-06", 19, 30))).toBe(true);
    // Without an end it lasts its day.
    expect(
      hasEnded(sample({ endsAt: null }), slovakInstant("2027-07-06", 23, 59)),
    ).toBe(false);
    expect(
      hasEnded(sample({ endsAt: null }), slovakInstant("2027-07-07")),
    ).toBe(true);
  });

  it("names months, days and counts", () => {
    expect(monthTitle("2027-07")).toBe("Júl 2027");
    expect(dayHeading("2027-07-13")).toBe("Utorok 13. júla");
    expect(dayLabel("2027-07-13", 2)).toBe("13. júla, počet podujatí: 2");
    expect([0, 1, 2, 4, 5, 11].map(countLabel)).toEqual([
      "0 podujatí",
      "1 podujatie",
      "2 podujatia",
      "4 podujatia",
      "5 podujatí",
      "11 podujatí",
    ]);
  });
});

describe("who, where and how much", () => {
  it("writes the card's lines", () => {
    expect(cardPlaceLine(camp, "2027-05-01")).toBe(
      "Senec · Prihlášky do 31. 5.",
    );
    expect(cardPlaceLine(camp, "2027-06-01")).toBe("Senec");
    expect(cardPlaceLine(sample(), "2027-05-01")).toBe("Online · 18:00");
    expect(
      placeShort({
        online: true,
        location: {
          name: null,
          address: null,
          town: "Pezinok",
          countyCode: "1",
        },
      }),
    ).toBe("Pezinok a online");
    expect(audienceCard(camp.audience)).toBe("Pre deti 6 – 12 rokov");
    expect(
      audienceCard({
        groups: ["children", "parents", "professionals"],
        ageFrom: 2,
        ageTo: 4,
        note: null,
      }),
    ).toBe("Pre deti 2 – 4 roky, rodičov a odborníkov");
    expect(
      audienceFacts({
        groups: ["children", "parents"],
        ageFrom: 7,
        ageTo: null,
        note: null,
      }),
    ).toBe("Deti od 7 rokov a rodičia");
    expect(
      audienceFacts({
        groups: ["parents"],
        ageFrom: null,
        ageTo: null,
        note: "Rodičia školákov",
      }),
    ).toBe("Rodičia školákov");
  });

  it("chooses the Slovak form of years", () => {
    expect(ageRange(0, 3)).toBe("0 – 3 roky");
    expect(ageRange(6, 12)).toBe("6 – 12 rokov");
    expect(ageRange(null, 1)).toBe("do 1 roka");
    expect(ageRange(1, null)).toBe("od 1 roka");
    expect(ageRange(5, 5)).toBe("5 rokov");
    expect(ageRange(null, null)).toBeNull();
  });
});

describe("text with links", () => {
  it("turns http and https addresses into links, nothing else", () => {
    expect(
      linkify("Viac na https://example.org/tabor. Alebo javascript:alert(1)"),
    ).toEqual([
      { text: "Viac na " },
      { url: "https://example.org/tabor" },
      { text: ". Alebo javascript:alert(1)" },
    ]);
    expect(linkify("(http://a.sk/x?y=1)")).toEqual([
      { text: "(" },
      { url: "http://a.sk/x?y=1" },
      { text: ")" },
    ]);
    expect(paragraphs("Prvý\n\n\nDruhý\nriadok")).toEqual([
      "Prvý",
      "Druhý\nriadok",
    ]);
  });
});
