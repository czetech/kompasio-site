import type { Component, JSX } from "solid-js";
import { splitProps } from "solid-js";
import { Dynamic } from "solid-js/web";
import type { LucideProps } from "lucide-solid";
import Circle from "~/components/Circle.tsx";

export type IconComponent = (props: LucideProps) => JSX.Element;

interface ButtonProps extends Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "children"
> {
  icon: IconComponent;
  text: string;
  compact?: boolean;
}

const Button: Component<ButtonProps> = (props) => {
  const [local, anchorProps] = splitProps(props, [
    "class",
    "icon",
    "text",
    "compact",
  ]);

  return (
    <a
      class="inline-flex h-8 items-center rounded-full border-y-2 border-r-2"
      classList={{ [local.class ?? ""]: !!local.class }}
      {...anchorProps}
    >
      <Circle>
        <Dynamic component={local.icon} />
      </Circle>
      <span
        classList={{
          "pr-6 pl-4": !local.compact,
          "text-sm pr-4 pl-3": local.compact,
        }}
      >
        {local.text}
      </span>
    </a>
  );
};

export default Button;
