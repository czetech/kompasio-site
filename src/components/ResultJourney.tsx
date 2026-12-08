import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import { isMatch, type Highlight, type JourneyHit } from "~/lib/search";

interface ResultJourneyProps {
  item: JourneyHit;
}

const ResultJourney: Component<ResultJourneyProps> = (props) => {
  const highlight = () => props.item._highlightResult;

  const titleMatched = () => isMatch(highlight()?.title);
  const hitDescription = () => highlight()?.descriptionHtml?.find(isMatch);
  const hitStepTitle = () =>
    highlight()?.steps?.find((step) => isMatch(step.title))?.title;
  const hitStepBody = (): Highlight | undefined => {
    for (const step of highlight()?.steps ?? []) {
      const hit = step.bodyHtml.find(isMatch);
      if (hit) return hit;
    }
    return undefined;
  };

  return (
    <a
      class="text-vibrant-blue rounded-3xl border p-6"
      href={`/zivotne-situacie/${props.item.slug}`}
    >
      <h2
        class="mb-4 text-2xl"
        innerHTML={highlight()?.title?.value ?? props.item.title}
      />
      <div class="mb-8">
        <For each={highlight()?.descriptionHtml}>
          {(paragraph) => <div innerHTML={paragraph.value} />}
        </For>
      </div>
      <Show when={!titleMatched() && !hitDescription() && hitStepTitle()}>
        {(stepTitle) => (
          <>
            <div class="text-lg" innerHTML={stepTitle().value} />
            <span class="text-red-orange">[názov kroku]</span>
          </>
        )}
      </Show>
      <Show
        when={
          !titleMatched() &&
          !hitDescription() &&
          !hitStepTitle() &&
          hitStepBody()
        }
      >
        {(stepBody) => (
          <>
            <div innerHTML={stepBody().value} />
            <span class="text-red-orange">[útržok z textu kroku]</span>
          </>
        )}
      </Show>
      <div class="flex pt-4">
        <p class="text-shuttle-white bg-vibrant-blue rounded-full px-2 text-sm">
          {props.item.category}
        </p>
      </div>
    </a>
  );
};

export default ResultJourney;
