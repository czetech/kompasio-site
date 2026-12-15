import type { Component } from "solid-js";
import { Show } from "solid-js";
import { illustrationFor } from "~/lib/event-types";
import type { CalendarEvent } from "~/lib/events";
import Illustration from "./Illustration.tsx";

interface EventPictureProps {
  event: CalendarEvent;
  typeLabel: string;
  /** On the cards: "ut 6. 7.", "12. – 16. 7." */
  dateLabel?: string | undefined;
  class?: string;
}

/**
 * The picture of an event with its type, and on the cards its date: the
 * author's own picture, cut to the frame from its centre, or the illustration
 * of the type (plan §5.5). Decoration only: everything is in the text too.
 */
const EventPicture: Component<EventPictureProps> = (props) => (
  <div class={`relative overflow-hidden ${props.class ?? ""}`}>
    <Show
      when={props.event.picture}
      fallback={
        <Illustration
          name={illustrationFor(props.event)}
          class="block h-full w-full"
        />
      }
    >
      {(picture) => (
        <img
          src={picture().url}
          width={picture().width}
          height={picture().height}
          alt=""
          loading="lazy"
          decoding="async"
          class="block h-full w-full object-cover"
        />
      )}
    </Show>
    <Show when={props.event.status === "cancelled"}>
      <span
        class={`bg-red-orange text-shuttle-white absolute top-2.5 left-2.5
          rounded-full px-3 py-1 text-xs font-semibold`}
      >
        Zrušené
      </span>
    </Show>
    <Show when={props.dateLabel}>
      <span
        class={`bg-space-blue text-shuttle-white absolute top-2.5 right-2.5
          rounded-full px-3 py-1 text-xs font-medium`}
      >
        {props.dateLabel}
      </span>
    </Show>
    <span
      class={`bg-shuttle-white text-space-blue absolute bottom-2.5 left-2.5
        rounded-full px-3 py-1 text-xs font-medium`}
    >
      {props.typeLabel}
    </span>
  </div>
);

export default EventPicture;
