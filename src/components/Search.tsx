import type { Component } from "solid-js";
import {
  For,
  Match,
  Switch,
  createMemo,
  createResource,
  createSignal,
  onMount,
} from "solid-js";
import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from "astro:transitions/client";
import { navigate } from "astro:transitions/client";
import { makeEventListener } from "@solid-primitives/event-listener";
import SearchIcon from "lucide-solid/icons/search";
import ArrowUp from "lucide-solid/icons/arrow-up";
import X from "lucide-solid/icons/x";
import Scrollable from "~/components/Scrollable.tsx";
import ResultJourney from "~/components/ResultJourney.tsx";
import ResultPlace from "~/components/ResultPlace.tsx";
import { searchAll } from "~/lib/search";

type Tab = "places" | "guides";

const PLACES_CATEGORY_ORIGIN = "https://kompasio.sk/app/sk/map/kategoria/";

/**
 * Search page. The query lives in the `?q=` parameter; the nav's search box
 * navigates to this page with `history: "replace"` on every keystroke, and the
 * handlers below turn those same-page navigations into a plain state update
 * instead of a full view transition.
 */
const Search: Component = () => {
  const [query, setQuery] = createSignal("");
  const [tab, setTab] = createSignal<Tab>("places");
  // An empty query matches every record, so it is not sent to Algolia, and the
  // results of an earlier query are hidden once the query is cleared.
  const hasQuery = () => query().trim() !== "";
  const [response] = createResource(
    () => (hasQuery() ? query() : null),
    searchAll,
  );
  const results = () => (hasQuery() ? response() : undefined);

  const isSamePage = (event: { from: URL; to: URL }) => {
    const fromUrl = new URL(event.from);
    const toUrl = new URL(event.to);
    fromUrl.search = "";
    toUrl.search = "";
    return fromUrl.href === toUrl.href;
  };

  const setQueryFromUrl = (url: URL) => {
    setQuery(url.searchParams.get("q") ?? "");
  };

  const handleAstroBeforePreparation = (
    event: TransitionBeforePreparationEvent,
  ) => {
    if (isSamePage(event)) event.loader = async () => {};
  };

  const handleAstroBeforeSwap = (event: TransitionBeforeSwapEvent) => {
    if (isSamePage(event)) {
      event.swap = () => {};
      event.viewTransition.skipTransition();
      setQueryFromUrl(event.to);
    }
  };

  const handleClose = () => {
    const previous = sessionStorage.getItem("searchReturnTo");
    sessionStorage.removeItem("searchReturnTo");
    void navigate(previous || "/");
  };

  const placesCount = () => results()?.places.nbHits ?? 0;
  const guidesCount = () => results()?.journeys.nbHits ?? 0;
  const resultsCount = createMemo(() => placesCount() + guidesCount());

  onMount(() => {
    makeEventListener(
      document,
      "astro:before-preparation",
      handleAstroBeforePreparation,
    );
    makeEventListener(document, "astro:before-swap", handleAstroBeforeSwap);

    setQueryFromUrl(new URL(window.location.href));
  });

  return (
    <div class="flex w-full max-w-5xl grow flex-col gap-y-4 p-4 xl:max-w-[80%]">
      <div class="flex justify-between gap-x-4">
        <div class="flex flex-col gap-y-4">
          <p class="flex items-center gap-x-2">
            <SearchIcon class="h-5 w-5" />
            <span>
              <Switch fallback="Zadajte hľadaný výraz">
                <Match when={hasQuery() && !resultsCount()}>
                  Nenašli sa žiadne výsledky
                </Match>
                <Match when={hasQuery() && resultsCount() === 1}>
                  <span>Nájdený {resultsCount()} výsledok</span>
                </Match>
                <Match
                  when={hasQuery() && resultsCount() > 1 && resultsCount() < 5}
                >
                  <span>Nájdené {resultsCount()} výsledky</span>
                </Match>
                <Match when={hasQuery() && resultsCount() >= 5}>
                  <span>Nájdených {resultsCount()} výsledkov</span>
                </Match>
              </Switch>
            </span>
          </p>
          <div class="text-vibrant-blue flex flex-col gap-y-2">
            <button
              type="button"
              class="flex items-center gap-x-2"
              onClick={() => setTab("places")}
            >
              <ArrowUp
                class={`bg-vibrant-blue text-shuttle-white h-4 w-4 rotate-90
                  rounded-full`}
              />
              <p
                classList={{ "font-semibold": tab() === "places" }}
                class="lg:font-semibold"
              >
                Miesta ({placesCount()})
              </p>
            </button>
            <button
              type="button"
              class="flex items-center gap-x-2"
              onClick={() => setTab("guides")}
            >
              <ArrowUp
                class={`bg-vibrant-blue text-shuttle-white h-4 w-4 rotate-90
                  rounded-full`}
              />
              <p
                classList={{ "font-semibold": tab() === "guides" }}
                class="lg:font-semibold"
              >
                Návody ({guidesCount()})
              </p>
            </button>
          </div>
        </div>
        <button
          type="button"
          aria-label="Zavrieť vyhľadávanie"
          class={`text-vibrant-blue relative right-[-8px] flex h-8 w-8
            items-center rounded-full border-2 p-1`}
          onClick={handleClose}
        >
          <X />
        </button>
      </div>
      <div class="grid h-full xl:grid-cols-2">
        <div classList={{ hidden: tab() !== "places" }} class="lg:block">
          <Scrollable class="px-6 pt-4 pb-8 md:px-8">
            <div
              class={"mb-8 flex flex-wrap gap-x-4 gap-y-2 overflow-x-clip pt-4"}
            >
              <For each={results()?.placeCategories.hits}>
                {(category) => (
                  <a
                    href={`${PLACES_CATEGORY_ORIGIN}${category.alias ?? ""}`}
                    class={`text-shuttle-white bg-vibrant-blue rounded-full px-2
                    text-sm text-nowrap`}
                  >
                    {category.name}
                  </a>
                )}
              </For>
            </div>

            <div class="flex flex-col gap-y-4">
              <For each={results()?.places.hits}>
                {(item) => <ResultPlace item={item} />}
              </For>
            </div>
          </Scrollable>
        </div>
        <div classList={{ hidden: tab() !== "guides" }} class="lg:block">
          <Scrollable class="px-6 pt-4 pb-8 md:px-8">
            <div
              class={"mb-8 flex flex-wrap gap-x-4 gap-y-2 overflow-x-clip pt-4"}
            >
              <For each={results()?.guideCategories.hits}>
                {(category) => (
                  <a
                    href={`/navody/${category.slug}`}
                    class={`text-shuttle-white bg-vibrant-blue rounded-full px-2
                    text-sm text-nowrap`}
                  >
                    {category.title}
                  </a>
                )}
              </For>
            </div>

            <div class="flex flex-col gap-y-4">
              <For each={results()?.journeys.hits}>
                {(item) => <ResultJourney item={item} />}
              </For>
            </div>
          </Scrollable>
        </div>
      </div>
    </div>
  );
};

export default Search;
