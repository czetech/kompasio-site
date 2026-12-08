import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import { isMatch, type PlaceHit } from "~/lib/search";

interface ResultPlaceProps {
  item: PlaceHit;
}

const PLACES_ORIGIN = "https://kompasio.sk/app/sk/map/";

const ResultPlace: Component<ResultPlaceProps> = (props) => {
  const highlight = () => props.item._highlightResult;

  const nameMatched = () => isMatch(highlight()?.name);
  const hitDescription = () => highlight()?.descriptionHtml?.find(isMatch);
  const hitShortDescription = () =>
    highlight()?.shortDescriptionHtml?.find(isMatch);

  const shortDescription = () =>
    highlight()?.shortDescriptionHtml?.map((paragraph) => paragraph.value) ??
    props.item.shortDescriptionHtml;

  return (
    <a
      class="bg-vibrant-blue relative rounded-3xl pt-16"
      href={`${PLACES_ORIGIN}${props.item.path}`}
    >
      <div class="text-vibrant-blue bg-shuttle-white rounded-3xl border p-6">
        <h2
          class="text-xl font-semibold"
          innerHTML={highlight()?.name?.value ?? props.item.name}
        />
        <p
          class="mb-4"
          innerHTML={
            highlight()?.town?.name?.value ?? props.item.town?.name ?? ""
          }
        />
        <div class="mb-8">
          <For each={shortDescription()}>
            {(paragraph) => <div innerHTML={paragraph} />}
          </For>
        </div>
        <Show
          when={!nameMatched() && !hitShortDescription() && hitDescription()}
        >
          {(description) => (
            <>
              <div innerHTML={description().value} />
              <span class="text-red-orange">[útržok z popisu miesta]</span>
            </>
          )}
        </Show>
        <div class="flex gap-x-4 overflow-x-clip pt-4">
          <For each={props.item.categories}>
            {(category) => (
              <p
                class={`text-shuttle-white bg-vibrant-blue rounded-full px-2
                text-sm text-nowrap`}
              >
                {category.name}
              </p>
            )}
          </For>
        </div>
      </div>
    </a>
  );
};

export default ResultPlace;
