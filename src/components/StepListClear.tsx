import type { Component } from "solid-js";
import { createPresence } from "@solid-primitives/presence";
import { journeyStore } from "~/stores/journey";
import InlineButton from "./InlineButton.tsx";

interface StepListClearProps {
  journeyUuid: string;
}

const StepListClear: Component<StepListClearProps> = (props) => {
  const { isVisible, isMounted } = createPresence(
    () => journeyStore.state.journeys?.[props.journeyUuid] !== undefined,
    { transitionDuration: 250 },
  );

  const handleClick = () => {
    if (window.confirm("Ste si istý, že chcete vymazať priebeh celého návodu?"))
      journeyStore.deleteJourney(props.journeyUuid);
  };

  return (
    <p
      classList={{ invisible: !isMounted(), "opacity-0": !isVisible() }}
      class="border-red-orange border-t pt-3 text-xs duration-250 md:pt-4"
    >
      <span>Ak chcete vymazať priebeh, môžete </span>
      <InlineButton onClick={handleClick}>
        označiť všetko ako nevybavené
      </InlineButton>
      <span>.</span>
    </p>
  );
};

export default StepListClear;
