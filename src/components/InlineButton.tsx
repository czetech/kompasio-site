import type { Component, JSX } from "solid-js";

type InlineButtonProps = JSX.HTMLAttributes<HTMLSpanElement>;

/** A button rendered as inline text, used inside running sentences. */
const InlineButton: Component<InlineButtonProps> = (props) => {
  const handleKeydown = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      (event.currentTarget as HTMLElement).click();
    }
  };

  return (
    <span
      onKeyDown={handleKeydown}
      role="button"
      tabindex="0"
      class="cursor-pointer font-medium underline"
      {...props}
    />
  );
};

export default InlineButton;
