import type { Component } from "solid-js";
import { For, Show, createSignal, onMount } from "solid-js";
import { createPresence } from "@solid-primitives/presence";
import Check from "lucide-solid/icons/check";
import StepButton from "./StepButton.tsx";
import InlineButton from "./InlineButton.tsx";
import { journeyStore } from "~/stores/journey";
import type { GuideTask } from "~/content/schemas";

interface StepUIProps {
  journeyUuid: string;
  stepUuid: string;
  stepTasks?: GuideTask[];
  /** Whether another step follows; changes the wording of the button. */
  hasNextStep: boolean;
}

/** Task checklist and "done" button of one journey step. */
const StepUI: Component<StepUIProps> = (props) => {
  let checkRef!: SVGSVGElement;

  const tasks = () => props.stepTasks ?? [];
  const stepState = journeyStore.getStepState(
    props.journeyUuid,
    props.stepUuid,
  );

  const [triggeredComplete, setTriggeredComplete] = createSignal(false);
  const { isVisible: isCompleteVisible, isMounted: isCompleteMounted } =
    createPresence(() => !stepState()?.isCompleted, {
      transitionDuration: 250,
    });

  const isAllTasksDone = () =>
    tasks().every((task) => stepState()?.tasks?.[task.uuid]?.isDone);

  const handleTaskInput = (taskUuid: string) => (event: InputEvent) => {
    journeyStore.setTaskDone(
      props.journeyUuid,
      props.stepUuid,
      taskUuid,
      (event.currentTarget as HTMLInputElement).checked,
    );
  };

  const handleCompleteClick = () => {
    setTriggeredComplete(true);
    journeyStore.setCompleted(props.journeyUuid, props.stepUuid, true);
  };

  const handleUndoClick = () => {
    setTriggeredComplete(false);
    journeyStore.deleteStep(props.journeyUuid, props.stepUuid);
  };

  onMount(() => {
    // The check mark is drawn with a stroke-dashoffset animation that needs
    // the real path length.
    const checkPath = checkRef.querySelector("path");
    if (checkPath) {
      checkPath.style.setProperty(
        "--path-length",
        `${checkPath.getTotalLength()}px`,
      );
    }
  });

  return (
    <div class="border-red-orange mb-6 border-y py-3 md:mb-8 md:py-4">
      <Show when={tasks().length}>
        <div class="mb-4 flex flex-col gap-y-3 md:mb-6 md:gap-y-4">
          <p class="text-red-orange font-semibold">Úlohy:</p>
          <For each={tasks()}>
            {(task) => (
              <div class="flex items-center gap-x-3 md:gap-x-4">
                <input
                  type="checkbox"
                  id={`task-${task.uuid}`}
                  checked={stepState()?.tasks?.[task.uuid]?.isDone ?? false}
                  onInput={handleTaskInput(task.uuid)}
                  disabled={stepState()?.isCompleted ?? false}
                  class={`peer accent-red-orange h-5 w-5 flex-none
                  enabled:cursor-pointer md:h-6 md:w-6`}
                />
                <label
                  for={`task-${task.uuid}`}
                  class="peer-enabled:cursor-pointer"
                >
                  {task.body}
                </label>
              </div>
            )}
          </For>
        </div>
      </Show>
      <div class="grid items-center *:col-start-1 *:row-start-1">
        <StepButton
          disabled={!isCompleteVisible() || !isAllTasksDone()}
          onClick={handleCompleteClick}
          classList={{
            invisible: !isCompleteMounted(),
            "opacity-0": !isCompleteVisible(),
          }}
          class="justify-self-center duration-250"
        >
          {props.hasNextStep ? "Vybavené, poďme ďalej!" : "Hotovo!"}
        </StepButton>
        <div
          classList={{ invisible: isCompleteMounted() }}
          class="flex items-center gap-x-4 md:gap-x-6"
        >
          <Check
            ref={checkRef}
            class="text-red-orange h-12 w-12 flex-none md:h-16 md:w-16"
            classList={{
              "motion-safe:[&_path]:animate-draw draw":
                triggeredComplete() && !isCompleteMounted(),
            }}
          />
          <div>
            <p class="text-red-orange font-semibold">Vybavené!</p>
            <p>
              <span>Ak sa chcete vrátiť späť, môžete tento krok návodu </span>
              <InlineButton onClick={handleUndoClick}>
                označiť ako nevybavený
              </InlineButton>
              <span>.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StepUI;
