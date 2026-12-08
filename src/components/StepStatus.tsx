import type { Component } from "solid-js";
import { createMemo } from "solid-js";
import Check from "lucide-solid/icons/check";
import Ellipsis from "lucide-solid/icons/ellipsis";
import { journeyStore } from "~/stores/journey";
import type { GuideTask } from "~/content/schemas";

interface StepStatusProps {
  journeyUuid: string;
  stepUuid: string;
  stepTasks?: GuideTask[];
  class?: string;
}

const VIEW_BOX_SIZE = 32;
const STROKE_WIDTH = 4;
const VIEW_BOX_HALF = VIEW_BOX_SIZE / 2;
const ICON_SIZE = VIEW_BOX_SIZE - STROKE_WIDTH * 2;
const ICON_XY = (VIEW_BOX_SIZE - ICON_SIZE) / 2;
const RADIUS = (VIEW_BOX_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Circular progress indicator for one step: task ratio, then a check mark. */
const StepStatus: Component<StepStatusProps> = (props) => {
  const tasks = () => props.stepTasks ?? [];
  const stepState = journeyStore.getStepState(
    props.journeyUuid,
    props.stepUuid,
  );

  const percentage = createMemo(() => {
    const all = tasks();
    if (!all.length) return 0;
    const done = all.filter(
      (task) => stepState()?.tasks?.[task.uuid]?.isDone,
    ).length;
    return done / all.length;
  });

  const isCompleted = createMemo(() => stepState()?.isCompleted ?? false);
  const progressOffset = () => CIRCUMFERENCE * (1 - percentage());

  const circleAttrs = {
    cx: String(VIEW_BOX_HALF),
    cy: String(VIEW_BOX_HALF),
    fill: "transparent",
    r: String(RADIUS),
    "stroke-width": String(STROKE_WIDTH),
  };

  return (
    <svg
      viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
      class={props.class}
      aria-label={`Priebeh: ${Math.round(percentage() * 100)}%`}
    >
      <circle
        class="stroke-frontier-gray fill-shuttle-white"
        {...circleAttrs}
      />
      <Ellipsis
        class="text-frontier-gray duration-250"
        classList={{ "opacity-0": !percentage() || isCompleted() }}
        size={ICON_SIZE}
        x={ICON_XY}
        y={ICON_XY}
      />
      <circle
        class="stroke-green-500 motion-safe:duration-250"
        stroke-dasharray={String(CIRCUMFERENCE)}
        stroke-dashoffset={String(progressOffset())}
        stroke-linecap="round"
        transform={`rotate(-90 ${VIEW_BOX_HALF} ${VIEW_BOX_HALF})`}
        {...circleAttrs}
      />
      <circle
        cx={VIEW_BOX_HALF}
        cy={VIEW_BOX_HALF}
        r={RADIUS + STROKE_WIDTH / 2}
        class="fill-green-500"
        classList={{ "opacity-0": !isCompleted() }}
      />
      <Check
        classList={{
          "opacity-0": !isCompleted(),
          "duration-250": isCompleted(),
        }}
        stroke-width="4"
        stroke-linecap="round"
        size={ICON_SIZE}
        x={ICON_XY}
        y={ICON_XY}
      />
    </svg>
  );
};

export default StepStatus;
