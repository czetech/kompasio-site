import type { Component } from "solid-js";
import { LINK_BUTTON } from "~/components/ui.tsx";
import {
  cardAudienceLine,
  cardDate,
  cardPlaceLine,
  type CalendarEvent,
} from "~/lib/events";
import EventPicture from "./EventPicture.tsx";

interface EventCardProps {
  event: CalendarEvent;
  typeLabel: string;
  today: string;
}

/** A card of the month's list, as in the design (plan §5.5). */
const EventCard: Component<EventCardProps> = (props) => (
  <article class="flex flex-col overflow-hidden rounded-2xl border-2">
    <EventPicture
      event={props.event}
      typeLabel={props.typeLabel}
      dateLabel={cardDate(props.event)}
      class="h-32 shrink-0"
    />
    <div class="flex grow flex-col gap-y-0.5 p-4">
      <h4 class="text-lg leading-snug font-semibold break-words">
        {props.event.title}
      </h4>
      <p class="text-frontier-gray text-sm">
        {cardPlaceLine(props.event, props.today)}
      </p>
      <p class="text-frontier-gray text-sm">{cardAudienceLine(props.event)}</p>
      {/* At the bottom, so the buttons of a row of cards line up. */}
      <div class="mt-auto pt-3">
        <a
          href={`/kalendar/podujatie?id=${props.event.id}`}
          aria-label={`Zobraziť detail: ${props.event.title}`}
          class={`${LINK_BUTTON.secondary} min-h-11 w-full text-sm`}
        >
          Zobraziť detail
        </a>
      </div>
    </div>
  </article>
);

export default EventCard;
