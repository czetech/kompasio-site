import type { Component } from "solid-js";
import { Show, createSignal, onMount } from "solid-js";
import { makeEventListener } from "@solid-primitives/event-listener";
import { journeyStepPath } from "~/lib/journeys";

interface StepListItemProps {
  journeySlug: string;
  /** Pathname at build time, used until the client takes over. */
  pathname: string;
  stepIndex: number;
  title: string;
  /** Prefix the title with the step number (journeys, not knowledge pages). */
  numbering: boolean;
}

const StepListItem: Component<StepListItemProps> = (props) => {
  const stepPath = () => journeyStepPath(props.journeySlug, props.stepIndex);

  const [isActive, setIsActive] = createSignal(props.pathname === stepPath());

  const handleAfterSwap = () => {
    setIsActive(window.location.pathname === stepPath());
  };

  onMount(() => {
    makeEventListener(document, "astro:after-swap", handleAfterSwap);
  });

  return (
    <a
      href={stepPath()}
      class="text-vibrant-blue hover:underline"
      classList={{ "font-semibold": isActive() }}
    >
      <Show when={props.numbering && props.stepIndex}>
        <span>{props.stepIndex}. </span>
      </Show>
      <span>{props.title}</span>
    </a>
  );
};

export default StepListItem;
