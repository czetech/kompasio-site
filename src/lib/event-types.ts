import { typeKey } from "~/lib/calendar";
import type { CalendarEvent } from "~/lib/events";

/**
 * Colour and illustration of each event type, from the design (plan §5.3).
 * Labels come from `content/tags.yaml`. A type added there later is drawn grey
 * with the neutral illustration until it gets an entry here.
 */

export type IllustrationName =
  "camp" | "lake" | "web" | "grid" | "circle" | "art" | "other";

interface TypeStyle {
  /** Marks in the grid and the dot of the type's chip. */
  mark: string;
  /** Ring of the chip's dot. */
  ring: string;
}

// Whole class names, so Tailwind finds them; colours are in global.css.
const STYLES: Record<string, TypeStyle> = {
  camp: { mark: "bg-event-camp", ring: "border-event-camp" },
  webinar: { mark: "bg-event-webinar", ring: "border-event-webinar" },
  "support-group": {
    mark: "bg-event-support-group",
    ring: "border-event-support-group",
  },
  workshop: { mark: "bg-event-workshop", ring: "border-event-workshop" },
  themed: { mark: "bg-event-themed", ring: "border-event-themed" },
  other: { mark: "bg-event-other", ring: "border-event-other" },
};

export const typeStyle = (key: string): TypeStyle =>
  STYLES[key] ?? STYLES["other"]!;

/**
 * The picture of an event without one of its own: camps take turns between
 * their two, a group that meets online only gets the faces on a screen.
 */
export const illustrationFor = (
  event: Pick<CalendarEvent, "id" | "type" | "online" | "location">,
): IllustrationName => {
  switch (typeKey(event.type)) {
    case "camp":
      return event.id % 2 === 0 ? "camp" : "lake";
    case "webinar":
      return "web";
    case "support-group":
      return event.online && !event.location?.town ? "grid" : "circle";
    case "workshop":
      return "art";
    case "themed":
      return "circle";
    default:
      return "other";
  }
};
