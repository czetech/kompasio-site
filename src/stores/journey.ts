import { createStore, produce } from "solid-js/store";
import { createRoot, batch, createMemo } from "solid-js";
import { makePersisted, storageSync } from "@solid-primitives/storage";

/**
 * Per-visitor progress through guide journeys, persisted in localStorage and
 * synced between tabs. Keyed by the content uuids so that renaming a journey or
 * step in the CMS does not lose progress.
 */

export interface TaskState {
  isDone?: boolean;
}

export interface StepState {
  isCompleted?: boolean;
  tasks?: Record<string, TaskState>;
}

export interface JourneyState {
  steps?: Record<string, StepState>;
}

export interface JourneyStoreState {
  journeys?: Record<string, JourneyState>;
}

const STORAGE_KEY = "journeyStore";

const createJourneyStore = () => {
  const [state, setState] = makePersisted(createStore<JourneyStoreState>({}), {
    name: STORAGE_KEY,
    sync: storageSync,
  });

  const ensureStep = (journeyUuid: string, stepUuid: string) => {
    setState(
      produce((state) => {
        state.journeys ??= {};
        state.journeys[journeyUuid] ??= {};
        state.journeys[journeyUuid].steps ??= {};
        state.journeys[journeyUuid].steps[stepUuid] ??= {};
      }),
    );
  };

  const getStepState = (journeyUuid: string, stepUuid: string) =>
    createMemo(() => state.journeys?.[journeyUuid]?.steps?.[stepUuid]);

  const setCompleted = (
    journeyUuid: string,
    stepUuid: string,
    isCompleted: boolean,
  ) => {
    batch(() => {
      ensureStep(journeyUuid, stepUuid);
      setState(
        produce((state) => {
          state.journeys![journeyUuid]!.steps![stepUuid]!.isCompleted =
            isCompleted;
        }),
      );
    });
  };

  const setTaskDone = (
    journeyUuid: string,
    stepUuid: string,
    taskUuid: string,
    isDone: boolean,
  ) => {
    batch(() => {
      ensureStep(journeyUuid, stepUuid);
      setState(
        produce((state) => {
          const step = state.journeys![journeyUuid]!.steps![stepUuid]!;
          step.tasks ??= {};
          step.tasks[taskUuid] ??= {};
          step.tasks[taskUuid].isDone = isDone;
        }),
      );
    });
  };

  const deleteStep = (journeyUuid: string, stepUuid: string) => {
    setState(
      produce((state) => {
        delete state.journeys?.[journeyUuid]?.steps?.[stepUuid];
      }),
    );
  };

  const deleteJourney = (journeyUuid: string) => {
    setState(
      produce((state) => {
        delete state.journeys?.[journeyUuid];
      }),
    );
  };

  return {
    state,
    getStepState,
    setCompleted,
    setTaskDone,
    deleteStep,
    deleteJourney,
  };
};

export const journeyStore = createRoot(createJourneyStore);
