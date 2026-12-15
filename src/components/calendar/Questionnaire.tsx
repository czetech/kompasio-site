import type { Component } from "solid-js";
import { For, Show, createSignal } from "solid-js";
import { createStore, reconcile } from "solid-js/store";
import Check from "lucide-solid/icons/check";
import type { Onboarding } from "~/content/schemas";
import { Chip, PrimaryButton, TextButton } from "~/components/ui.tsx";
import { answersStore } from "~/stores/answers";

interface QuestionnaireProps {
  /** The questions the calendar can use (region, child's age). */
  questions: Onboarding["questions"];
  on: boolean;
  /** Called after answers were saved, with whether the filter is on. */
  onChange: () => void;
}

/**
 * "Podľa vstupného dotazníka" (plan P19, §5.5): the switch of the design, and
 * the two questions in place under it for visitors without answers.
 */
const Questionnaire: Component<QuestionnaireProps> = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [draft, setDraft] = createStore<Record<string, string[]>>({});

  /** The chosen answers' labels: "Bratislavský kraj · 7 – 10 rokov". */
  const summary = () =>
    props.questions
      .flatMap((question) =>
        question.options
          .filter((option) =>
            option.tags.every((tag) =>
              (answersStore.state.answers[question.key] ?? []).includes(tag),
            ),
          )
          .map((option) => option.label),
      )
      .join(" · ");

  const open = () => {
    setDraft(
      reconcile(
        Object.fromEntries(
          Object.entries(answersStore.state.answers).map(([key, tags]) => [
            key,
            [...tags],
          ]),
        ),
      ),
    );
    setEditing(true);
  };

  const toggleSwitch = () => {
    if (props.on) {
      answersStore.setOff(true);
      setEditing(false);
      props.onChange();
    } else if (answersStore.hasAnswers()) {
      answersStore.setOff(false);
      props.onChange();
    } else {
      open();
    }
  };

  const isChosen = (key: string, tags: string[]) =>
    tags.every((tag) => (draft[key] ?? []).includes(tag));

  const choose = (
    question: Onboarding["questions"][number],
    tags: string[],
  ) => {
    const current = draft[question.key] ?? [];
    if (question.type === "single") {
      setDraft(question.key, isChosen(question.key, tags) ? [] : [...tags]);
    } else {
      setDraft(
        question.key,
        isChosen(question.key, tags)
          ? current.filter((tag) => !tags.includes(tag))
          : [...new Set([...current, ...tags])],
      );
    }
  };

  const apply = () => {
    answersStore.setAnswers({ ...draft });
    answersStore.setOff(!answersStore.hasAnswers());
    setEditing(false);
    props.onChange();
  };

  const forget = () => {
    answersStore.clear();
    setEditing(false);
    props.onChange();
  };

  return (
    <div class="flex flex-col gap-y-2">
      <button
        type="button"
        aria-pressed={props.on}
        onClick={toggleSwitch}
        class={`focus-visible:outline-vibrant-blue flex min-h-12 items-center
          justify-between gap-x-3 rounded-full border-2 pr-3 pl-5 text-left
          font-medium focus-visible:outline-2 focus-visible:outline-offset-2`}
        classList={{
          "bg-red-orange border-red-orange text-shuttle-white": props.on,
          "border-frontier-gray/50 hover:bg-shuttle-white-dark": !props.on,
        }}
      >
        <span>Podľa vstupného dotazníka</span>
        <span
          class={`bg-shuttle-white flex h-6 w-6 shrink-0 items-center
            justify-center rounded-md border-2`}
          classList={{
            "border-shuttle-white": props.on,
            "border-frontier-gray": !props.on,
          }}
        >
          <Show when={props.on}>
            <Check class="text-red-orange h-4 w-4" stroke-width={3.5} />
          </Show>
        </span>
      </button>

      <Show when={props.on && !editing() && summary()}>
        <p class="text-sm">
          {summary()} ·{" "}
          <TextButton onClick={open} class="min-h-0 text-sm">
            Zmeniť
          </TextButton>
        </p>
      </Show>

      <Show when={editing()}>
        <div
          role="group"
          aria-label="Vstupný dotazník"
          class="flex flex-col gap-y-5 rounded-2xl border-2 p-4"
        >
          <p class="text-sm">
            Podľa odpovedí vám ukážeme podujatia vo vašom kraji, online a pre
            vek vášho dieťaťa. Odpovede zostanú v tomto prehliadači.
          </p>
          <For each={props.questions}>
            {(question) => (
              <fieldset class="flex min-w-0 flex-col gap-y-2">
                <legend class="mb-2 font-medium">{question.title}</legend>
                <Show when={question.hint}>
                  <p class="text-frontier-gray -mt-1 text-sm">
                    {question.hint}
                  </p>
                </Show>
                <div class="flex flex-wrap gap-2">
                  <For each={question.options}>
                    {(option) => (
                      <Chip
                        pressed={isChosen(question.key, option.tags)}
                        onClick={() => choose(question, option.tags)}
                      >
                        {option.label}
                      </Chip>
                    )}
                  </For>
                </div>
              </fieldset>
            )}
          </For>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
            <PrimaryButton type="button" onClick={apply}>
              Použiť
            </PrimaryButton>
            <TextButton onClick={() => setEditing(false)}>Zrušiť</TextButton>
            <Show when={answersStore.hasAnswers()}>
              <TextButton onClick={forget}>Vymazať odpovede</TextButton>
            </Show>
          </div>
        </div>
      </Show>
    </div>
  );
};

export default Questionnaire;
