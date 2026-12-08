import type { JSX, ParentComponent } from "solid-js";
import { Show, splitProps } from "solid-js";

interface StepButtonProps {
  /** Render as a link instead of a button. */
  href?: string;
  secondary?: boolean;
  disabled?: boolean;
  class?: string;
  classList?: Record<string, boolean | undefined>;
  style?: JSX.CSSProperties | string;
  onClick?: JSX.EventHandlerUnion<HTMLElement, MouseEvent>;
}

const CLASS_COMMON = `disabled:bg-frontier-gray rounded-full border px-4 py-2
  font-medium enabled:cursor-pointer`;
const CLASS_PRIMARY = `bg-red-orange hover:bg-red-orange-light
  active:bg-red-orange-dark text-shuttle-white border-transparent`;
const CLASS_SECONDARY = `bg-shuttle-white hover:bg-shuttle-white-light
  active:bg-shuttle-white-dark text-space-blue border-red-orange`;

const StepButton: ParentComponent<StepButtonProps> = (props) => {
  const [local, rest] = splitProps(props, [
    "href",
    "secondary",
    "class",
    "classList",
  ]);

  const classList = () => ({
    [CLASS_COMMON]: true,
    [CLASS_PRIMARY]: !local.secondary,
    [CLASS_SECONDARY]: !!local.secondary,
    [local.class ?? ""]: !!local.class,
    ...local.classList,
  });

  return (
    <Show
      when={local.href}
      fallback={<button type="button" classList={classList()} {...rest} />}
    >
      {(href) => <a href={href()} classList={classList()} {...rest} />}
    </Show>
  );
};

export default StepButton;
