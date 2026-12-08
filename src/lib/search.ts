import { algoliasearch, type SearchResponse } from "algoliasearch";

/**
 * Algolia client for the public search page.
 *
 * The indices are built by `src/scripts/algolia-index.ts`; the hit shapes below
 * mirror the objects that script writes. The key is a search-only key.
 */

const ALGOLIA_APP_ID = "82UVQ4A8PK";
const ALGOLIA_SEARCH_KEY = "7ae17487a91af2d6759e1ff809892bb7";

export type MatchLevel = "none" | "partial" | "full";

export interface Highlight {
  value: string;
  matchLevel: MatchLevel;
  matchedWords: string[];
}

export interface PlaceHit {
  objectID: string;
  alias: string;
  name: string;
  shortDescriptionHtml: string[];
  descriptionHtml: string[];
  town: { id: number; code: string | null; name: string } | null;
  categories: { alias: string | null; name: string }[];
  path: string;
  _highlightResult?: {
    name?: Highlight;
    town?: { name?: Highlight };
    shortDescriptionHtml?: Highlight[];
    descriptionHtml?: Highlight[];
  };
}

export interface JourneyHit {
  objectID: string;
  title: string;
  slug: string;
  category: string;
  descriptionHtml: string[];
  steps: { title: string; bodyHtml: string[] }[];
  _highlightResult?: {
    title?: Highlight;
    descriptionHtml?: Highlight[];
    steps?: { title: Highlight; bodyHtml: Highlight[] }[];
  };
}

export interface PlaceCategoryHit {
  objectID: string;
  alias: string | null;
  name: string;
}

export interface GuideCategoryHit {
  objectID: string;
  title: string;
  slug: string;
}

export interface SearchResults {
  places: SearchResponse<PlaceHit>;
  journeys: SearchResponse<JourneyHit>;
  placeCategories: SearchResponse<PlaceCategoryHit>;
  guideCategories: SearchResponse<GuideCategoryHit>;
}

const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_KEY);

export const searchAll = async (query: string): Promise<SearchResults> => {
  const { results } = await client.search({
    requests: [
      { indexName: "places", query, hitsPerPage: 100 },
      { indexName: "guides_journeys", query, hitsPerPage: 100 },
      { indexName: "places_categories", query, hitsPerPage: 10 },
      { indexName: "guides_categories", query, hitsPerPage: 10 },
    ],
  });

  // All requests above are plain index searches, so every result is a
  // `SearchResponse` (never a facet-values response).
  return {
    places: results[0] as SearchResponse<PlaceHit>,
    journeys: results[1] as SearchResponse<JourneyHit>,
    placeCategories: results[2] as SearchResponse<PlaceCategoryHit>,
    guideCategories: results[3] as SearchResponse<GuideCategoryHit>,
  };
};

export const isMatch = (highlight: Highlight | undefined) =>
  highlight !== undefined && highlight.matchLevel !== "none";
