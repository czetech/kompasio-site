import type { Component } from "solid-js";
import { For, Index, Show } from "solid-js";
import type { MonthGrid as Grid } from "~/lib/calendar";
import { typeStyle } from "~/lib/event-types";
import { dayLabel } from "~/lib/events";

interface MonthGridProps {
  grid: Grid;
  /** Chosen day, `YYYY-MM-DD`. */
  selected: string | null;
  onPick: (date: string) => void;
}

const WEEK = ["po", "ut", "st", "št", "pi", "so", "ne"];

/**
 * The month of the design (plan §5.5): a day with events is a button with a
 * mark per type, a bar for events of several days and a dot for events of one
 * day; the chosen day is filled orange. Past days are greyed, today outlined.
 */
const MonthGrid: Component<MonthGridProps> = (props) => (
  <div class="grid grid-cols-7 gap-y-0.5 text-center">
    <For each={WEEK}>
      {(name) => (
        <span
          aria-hidden="true"
          class="text-frontier-gray h-6 text-xs leading-6"
        >
          {name}
        </span>
      )}
    </For>
    <Index each={Array.from({ length: props.grid.leading })}>
      {() => <span aria-hidden="true" />}
    </Index>
    <For each={props.grid.days}>
      {(cell) => {
        const selected = () => props.selected === cell.date;
        const marks = () => (
          <>
            <For each={cell.bars}>
              {(type) => (
                <span
                  class="block h-1.5 w-full"
                  classList={{
                    "bg-shuttle-white": selected(),
                    [typeStyle(type).mark]: !selected(),
                  }}
                />
              )}
            </For>
            <Show when={cell.dots.length > 0}>
              <span class="flex justify-center gap-x-1">
                <For each={cell.dots}>
                  {(type) => (
                    <span
                      class="block h-1.5 w-1.5 rounded-full"
                      classList={{
                        "bg-shuttle-white": selected(),
                        [typeStyle(type).mark]: !selected(),
                      }}
                    />
                  )}
                </For>
              </span>
            </Show>
          </>
        );
        return (
          <div class="h-11">
            <Show
              when={cell.events.length > 0}
              fallback={
                <span
                  class={`mx-auto flex h-9 w-9 items-start justify-center
                  rounded-xl pt-1 text-sm`}
                  classList={{
                    "text-frontier-gray/60": cell.isPast,
                    "outline-vibrant-blue outline-2 -outline-offset-2":
                      cell.isToday,
                  }}
                >
                  {cell.day}
                </span>
              }
            >
              <button
                type="button"
                aria-label={dayLabel(cell.date, cell.events.length)}
                aria-pressed={selected()}
                onClick={() => props.onPick(cell.date)}
                class={`focus-visible:outline-vibrant-blue flex h-11 w-full
                flex-col items-center gap-y-0.5 rounded-xl pt-1 text-sm
                font-semibold focus-visible:outline-2
                focus-visible:outline-offset-1`}
                classList={{
                  "bg-red-orange text-shuttle-white": selected(),
                  "hover:bg-shuttle-white-dark": !selected(),
                  "outline-vibrant-blue outline-2 -outline-offset-2":
                    cell.isToday && !selected(),
                }}
              >
                <span aria-hidden="true">{cell.day}</span>
                {marks()}
              </button>
            </Show>
          </div>
        );
      }}
    </For>
  </div>
);

export default MonthGrid;
