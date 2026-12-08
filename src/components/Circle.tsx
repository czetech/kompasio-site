import type { Component, JSX } from "solid-js";
import { splitProps } from "solid-js";

type CircleProps = JSX.HTMLAttributes<HTMLDivElement>;

const Circle: Component<CircleProps> = (props) => {
  const [local, divProps] = splitProps(props, ["class"]);

  return (
    <div
      class="flex h-8 w-8 items-center rounded-full border-2 p-1"
      classList={{ [local.class ?? ""]: !!local.class }}
      {...divProps}
    />
  );
};

export default Circle;
