import type { CalendarEvent } from "~/lib/events";
import { slovakInstant } from "~/lib/slovak-time";

/** An event as the API sends it; times given in Slovak time. */
export const sample = (
  changes: Partial<CalendarEvent> = {},
): CalendarEvent => ({
  id: 1,
  status: "published",
  type: "event:webinar",
  title: "Ako zvládnuť zmeny v lete",
  description: "",
  startsAt: slovakInstant("2027-07-06", 18).toISOString(),
  endsAt: slovakInstant("2027-07-06", 19, 30).toISOString(),
  allDay: false,
  online: true,
  location: null,
  audience: { groups: ["parents"], ageFrom: null, ageTo: null, note: null },
  price: { free: true, text: null },
  registration: { deadline: null, note: null },
  goodToKnow: [],
  ledBy: null,
  organizer: { name: "Vzorová poradňa", email: null, phone: null },
  url: "https://example.org",
  picture: null,
  cancelNote: null,
  shareUrl: "https://podujatia.kompasio.sk/1",
  updatedAt: "2027-02-20T09:14:03Z",
  ...changes,
});
