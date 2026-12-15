import { createRoot } from "solid-js";
import { createStore, reconcile } from "solid-js/store";
import { makePersisted, storageSync } from "@solid-primitives/storage";
import type { Onboarding } from "~/content/schemas";

/**
 * Answers to the questionnaire (plan P19), kept in this browser and shared
 * between tabs like the guide progress. A signed-in user's answers are also
 * saved to the profile in kompasio-core; the calendar island does that.
 */

export interface AnswersState {
  /** Question key → tags of the chosen answers. */
  answers: Record<string, string[]>;
  /** The calendar's switch was turned off on this device. */
  off?: boolean;
}

const STORAGE_KEY = "kompasioAnswers";

const createAnswersStore = () => {
  const [state, setState] = makePersisted(
    createStore<AnswersState>({ answers: {} }),
    { name: STORAGE_KEY, sync: storageSync },
  );

  /** Every tag of every chosen answer. */
  const tags = () => [...new Set(Object.values(state.answers).flat())];

  const hasAnswers = () => tags().length > 0;

  const setAnswers = (answers: Record<string, string[]>) => {
    const kept = Object.fromEntries(
      Object.entries(answers).filter(([, chosen]) => chosen.length > 0),
    );
    setState("answers", reconcile(kept));
  };

  const setOff = (off: boolean) => setState("off", off);

  const clear = () => {
    setState("answers", reconcile({}));
    setState("off", false);
  };

  return { state, tags, hasAnswers, setAnswers, setOff, clear };
};

export const answersStore = createRoot(createAnswersStore);

/** Answers recovered from the tags of a profile. */
export const answersFromTags = (
  questions: Onboarding["questions"],
  tags: string[],
): Record<string, string[]> => {
  const owned = new Set(tags);
  const answers: Record<string, string[]> = {};
  for (const question of questions) {
    const chosen = question.options
      .filter((option) => option.tags.every((tag) => owned.has(tag)))
      .flatMap((option) => option.tags);
    if (chosen.length > 0) answers[question.key] = [...new Set(chosen)];
  }
  return answers;
};
