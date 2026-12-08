import type { Component } from "solid-js";
import { Show, createEffect, createSignal, onMount } from "solid-js";
import { createPresence } from "@solid-primitives/presence";
import { makeEventListener } from "@solid-primitives/event-listener";
import ListOrdered from "lucide-solid/icons/list-ordered";
import X from "lucide-solid/icons/x";

const PRESENCE_OPTIONS = { transitionDuration: 100 };

/**
 * Floating button that opens the step list on small screens. The list itself
 * is a sibling styled with `peer-[.is-open]:` variants, so this component only
 * toggles the `is-open` class on its parent.
 */
const StepListToggle: Component = () => {
  let buttonRef!: HTMLButtonElement;

  const [isOpen, setIsOpen] = createSignal(false);
  const { isMounted: isOpenMounted } = createPresence(
    () => !isOpen(),
    PRESENCE_OPTIONS,
  );
  const { isMounted: isCloseMounted } = createPresence(
    isOpen,
    PRESENCE_OPTIONS,
  );

  const parentClassList = () => buttonRef.parentElement!.classList;

  const handleClick = () => {
    setIsOpen((isOpen) => !isOpen);
  };

  const handleKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && isOpen()) setIsOpen(false);
  };

  createEffect(() => {
    parentClassList().toggle("is-open", isOpen());
  });

  onMount(() => {
    parentClassList().add("peer");
    makeEventListener(document, "keydown", handleKeydown);
  });

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-controls="step-list-content"
      aria-label="Zoznam krokov"
      class={`bg-vibrant-blue text-shuttle-white fixed right-6 bottom-6 flex
        h-12 w-12 items-center justify-center rounded-full shadow-lg md:hidden
        [&_svg]:absolute [&_svg]:h-8 [&_svg]:w-8 [&_svg]:stroke-1
        [&_svg]:duration-150`}
      aria-expanded={isOpen()}
      onClick={handleClick}
    >
      <Show when={isOpenMounted()}>
        <ListOrdered classList={{ "opacity-0": isCloseMounted() }} />
      </Show>
      <Show when={isCloseMounted()}>
        <X classList={{ "opacity-0": isOpenMounted() }} />
      </Show>
    </button>
  );
};

export default StepListToggle;
