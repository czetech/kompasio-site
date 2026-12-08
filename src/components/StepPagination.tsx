import type { Component } from "solid-js";
import { Show, createEffect, createSignal, on } from "solid-js";
import ChevronLeft from "lucide-solid/icons/chevron-left";
import ChevronRight from "lucide-solid/icons/chevron-right";
import StepButton from "./StepButton.tsx";
import { journeyStore } from "~/stores/journey";
import { journeyStepPath } from "~/lib/journeys";
import type { GuideJourney } from "~/content/schemas";

interface StepPaginationProps {
  journeySlug: string;
  journeyUuid: string;
  stepUuid: string;
  previousStepIndex: number | null;
  previousStepTitle?: string;
  nextStepIndex: number | null;
  nextStepTitle?: string;
  type: GuideJourney["type"];
}

const StepPagination: Component<StepPaginationProps> = (props) => {
  const stepState = journeyStore.getStepState(
    props.journeyUuid,
    props.stepUuid,
  );

  // Animate the "next" button only when the step was completed on this page,
  // not when it was already completed on load.
  const [triggeredComplete, setTriggeredComplete] = createSignal(false);

  createEffect(
    on(
      () => stepState()?.isCompleted ?? false,
      (isCompleted) => {
        setTriggeredComplete(isCompleted);
      },
      { defer: true },
    ),
  );

  return (
    <div
      class={`flex flex-col justify-between gap-x-8 gap-y-4 lg:flex-row-reverse
        lg:items-center`}
      classList={{ "!justify-end": props.previousStepIndex === null }}
    >
      <Show when={props.nextStepIndex}>
        {(nextStepIndex) => (
          <StepButton
            secondary={!stepState()?.isCompleted}
            classList={{
              "motion-safe:animate-spring": triggeredComplete(),
            }}
            style="--spring-shift: -1rem;"
            class={`flex max-w-full min-w-0 items-center gap-x-2 self-end pr-1
            duration-250 lg:self-auto lg:pr-2`}
            href={journeyStepPath(props.journeySlug, nextStepIndex())}
          >
            <div class="flex min-w-0 flex-col">
              <div>
                {props.type === "journey" ? "Nasledujúci krok" : "Čítať ďalej"}
              </div>
              <div class="truncate text-xs">{props.nextStepTitle}</div>
            </div>
            <ChevronRight class="flex-none" />
          </StepButton>
        )}
      </Show>
      <Show when={props.previousStepIndex !== null}>
        <StepButton
          secondary
          class={`flex max-w-full min-w-0 items-center gap-x-2 self-start pl-1
            lg:self-auto lg:pl-2`}
          href={journeyStepPath(props.journeySlug, props.previousStepIndex!)}
        >
          <ChevronLeft class="flex-none" />
          <div class="flex min-w-0 flex-col">
            <div>
              {props.type === "journey" ? "Predchádzajúci krok" : "Naspäť"}
            </div>
            <div class="truncate text-xs">{props.previousStepTitle}</div>
          </div>
        </StepButton>
      </Show>
    </div>
  );
};

export default StepPagination;
