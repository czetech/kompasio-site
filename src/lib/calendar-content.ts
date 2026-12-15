import { calendarQuestions } from "~/lib/calendar";
import { getSingleton } from "~/lib/content";

/**
 * What the calendar's islands need from `content/`: the event types and
 * regions of `tags.yaml`, the questions of `onboarding.yaml` and the NGO's
 * contact address. Read at build time.
 */
export const loadCalendarContent = async () => {
  const [tags, onboarding, contact] = await Promise.all([
    getSingleton("tags"),
    getSingleton("onboarding"),
    getSingleton("contact"),
  ]);
  const namespace = (key: string) =>
    tags.data.namespaces.find((ns) => ns.key === key)?.tags ?? [];
  return {
    types: namespace("event").map((tag) => ({
      key: tag.key.replace(/^event:/, ""),
      label: tag.label,
    })),
    regions: namespace("region").map((tag) => ({
      code: tag.key.replace(/^region:/, ""),
      label: tag.label,
    })),
    questions: calendarQuestions(onboarding.data.questions),
    contactEmail: contact.data.emailAddress,
  };
};
