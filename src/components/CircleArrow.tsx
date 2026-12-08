import type { Component } from "solid-js";
import ArrowUp from "lucide-solid/icons/arrow-up";
import Circle from "./Circle.tsx";

interface CircleArrowProps {
  /** Clockwise rotation of the arrow in degrees; 0 points up. */
  direction?: number;
}

const CircleArrow: Component<CircleArrowProps> = (props) => (
  <Circle>
    <ArrowUp style={{ transform: `rotate(${props.direction ?? 0}deg)` }} />
  </Circle>
);

export default CircleArrow;
