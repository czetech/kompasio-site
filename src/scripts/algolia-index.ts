import { algoliasearch } from "algoliasearch";
import { and, eq, inArray } from "drizzle-orm";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { glob } from "glob";
import { parseFragment, serializeOuter } from "parse5";
import { parse } from "yaml";

import { db } from "~/db/index.ts";
import * as schema from "~/db/schema.ts";
import {
  guideCategorySchema,
  guideJourneySchema,
  type GuideCategory,
  type GuideJourney,
} from "~/content/schemas";
import { renderMarkdown } from "~/lib/markdown";

/**
 * Builds the Algolia indices used by the site search (see `src/lib/search.ts`
 * for the hit shapes the frontend expects).
 *
 *   guides_categories, guides_journeys  ← content/*.yaml
 *   places, places_categories           ← the PHP app's MySQL database
 *
 * Usage: tsx src/scripts/algolia-index.ts [--type <type>] [--id <id>]
 *
 * Without arguments every index is rebuilt atomically. `--type` limits the run
 * to one index; `--id` syncs a single object (deleting it from Algolia when it
 * no longer exists in the source). Requires ALGOLIA_APP_ID, ALGOLIA_ADMIN_KEY
 * and, for the place indices, DATABASE_URL.
 */

const VALID_TYPES = [
  "guides_categories",
  "guides_journeys",
  "places",
  "places_categories",
] as const;
type IndexType = (typeof VALID_TYPES)[number];

type Place = typeof schema.place.$inferSelect;
type Category = typeof schema.category.$inferSelect;
type PlaceParameterValue = typeof schema.placeParameterValue.$inferSelect;

type AlgoliaObject = Record<string, unknown>;

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing environment variable ${name}`);
    process.exit(1);
  }
  return value;
};

const client = algoliasearch(
  requireEnv("ALGOLIA_APP_ID"),
  requireEnv("ALGOLIA_ADMIN_KEY"),
);

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const contentDir = path.resolve(scriptDir, "..", "..", "content");

const isIndexType = (value: string): value is IndexType =>
  (VALID_TYPES as readonly string[]).includes(value);

function usage(): never {
  console.error(
    "Usage: tsx src/scripts/algolia-index.ts [--type <type>] [--id <id>]",
  );
  process.exit(1);
}

function parseArgs(): { type: IndexType | null; id: string | null } {
  const args = process.argv.slice(2);
  let type: IndexType | null = null;
  let id: string | null = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const value = args[i + 1];
    if (arg === "--type" && value) {
      if (!isIndexType(value)) {
        console.error(
          `Invalid type: ${value}. Valid types: ${VALID_TYPES.join(", ")}`,
        );
        process.exit(1);
      }
      type = value;
      i++;
    } else if (arg === "--id" && value) {
      id = value;
      i++;
    } else {
      usage();
    }
  }

  if (id && !type) {
    console.error("--id requires --type");
    process.exit(1);
  }

  return { type, id };
}

/** Splits an HTML string into its top-level elements, one string each. */
const splitTopLevelElements = (html: string): string[] =>
  parseFragment(html).childNodes.flatMap((node) =>
    "value" in node && !node.value.trim() ? [] : [serializeOuter(node)],
  );

const markdownToElements = async (markdown: string) =>
  splitTopLevelElements(await renderMarkdown(markdown));

const stripImages = (html: string) => html.replace(/<img[^>]*>/gi, "");

async function syncSingle(
  indexName: IndexType,
  objectID: string,
  body: AlgoliaObject | null,
) {
  if (body === null) {
    console.log(
      `- ID ${objectID} not in source or not public, deleting from Algolia`,
    );
    await client.deleteObject({ indexName, objectID });
  } else {
    await client.addOrUpdateObject({ indexName, objectID, body });
    console.log(`- Synced ID ${objectID}`);
  }
}

async function replaceAll(
  indexName: IndexType,
  objects: (AlgoliaObject & { objectID: string })[],
) {
  if (objects.length === 0) {
    console.error(
      `- ABORT: 0 objects built for ${indexName}. Refusing to wipe index. ` +
        "Check that source data exists.",
    );
    process.exit(1);
  }
  console.log(`- Built ${objects.length} objects, replacing index atomically`);
  await client.replaceAllObjects({ indexName, objects });
  console.log(`- Replaced ${indexName} with ${objects.length} objects`);
}

// ----- content YAML -----

interface ContentFile<T> {
  slug: string;
  data: T;
}

async function loadContentFiles<T>(
  dir: string,
  parseData: (raw: unknown, file: string) => T,
): Promise<ContentFile<T>[]> {
  const filePaths = await glob(path.join(contentDir, dir, "*.yaml"));
  const files: ContentFile<T>[] = [];
  for (const filePath of filePaths) {
    const raw: unknown = parse(await fs.readFile(filePath, "utf8"));
    files.push({
      slug: path.parse(filePath).name,
      data: parseData(raw, filePath),
    });
  }
  return files;
}

const loadGuideCategories = () =>
  loadContentFiles("guides_categories", (raw, file) => {
    const result = guideCategorySchema.safeParse(raw);
    if (!result.success) {
      throw new Error(`Invalid guide category ${file}: ${result.error}`);
    }
    return result.data;
  });

const loadGuideJourneys = () =>
  loadContentFiles("guides_journeys", (raw, file) => {
    const result = guideJourneySchema.safeParse(raw);
    if (!result.success) {
      throw new Error(`Invalid guide journey ${file}: ${result.error}`);
    }
    return result.data;
  });

// ----- guides_categories -----

async function buildGuideCategoryObject({
  slug,
  data,
}: ContentFile<GuideCategory>) {
  return {
    title: data.title,
    descriptionHtml: await markdownToElements(data.description),
    slug,
  };
}

async function indexGuidesCategories(singleId: string | null) {
  console.log("Syncing guides_categories");
  const files = await loadGuideCategories();

  if (singleId) {
    const file = files.find((f) => f.data.uuid === singleId);
    const body = file ? await buildGuideCategoryObject(file) : null;
    await syncSingle("guides_categories", singleId, body);
    return;
  }

  const objects = [];
  for (const file of files) {
    objects.push({
      objectID: file.data.uuid,
      ...(await buildGuideCategoryObject(file)),
    });
    console.log(`- Built ID ${file.data.uuid}`);
  }
  await replaceAll("guides_categories", objects);
}

// ----- guides_journeys -----

async function indexGuidesJourneys(singleId: string | null) {
  console.log("Syncing guides_journeys");

  const categoriesByUuid = new Map(
    (await loadGuideCategories()).map((file) => [file.data.uuid, file.data]),
  );
  // Only published guides have pages, so only they may be searchable. In
  // single-object mode an unpublished guide counts as missing and is deleted.
  const files = (await loadGuideJourneys()).filter((file) => file.data.active);

  const buildObject = async ({ slug, data }: ContentFile<GuideJourney>) => {
    const steps = [];
    for (const step of data.steps) {
      steps.push({
        title: step.title,
        bodyHtml: await markdownToElements(step.body),
      });
    }
    const category = categoriesByUuid.get(data.category);
    if (!category) {
      throw new Error(
        `Journey ${slug} references unknown category ${data.category}`,
      );
    }
    return {
      title: data.title,
      descriptionHtml: await markdownToElements(data.description),
      steps,
      category: category.title,
      slug,
    };
  };

  if (singleId) {
    const file = files.find((f) => f.data.uuid === singleId);
    const body = file ? await buildObject(file) : null;
    await syncSingle("guides_journeys", singleId, body);
    return;
  }

  const objects = [];
  for (const file of files) {
    objects.push({ objectID: file.data.uuid, ...(await buildObject(file)) });
    console.log(`- Built ID ${file.data.uuid}`);
  }
  await replaceAll("guides_journeys", objects);
}

// ----- places -----

/**
 * Parameter values are stored as comma-separated option ids in one varchar
 * column (see docs/php/database.md); this turns them into
 * `{ [parameterId]: optionId[] }` for faceting.
 */
const buildPlaceParameters = (
  placeId: number,
  placeParameterValues: PlaceParameterValue[],
): Record<number, number[]> => {
  const parameters: Record<number, Set<number>> = {};
  for (const value of placeParameterValues) {
    if (value.placeId !== placeId || value.parameterId === null) continue;
    const options = (parameters[value.parameterId] ??= new Set());
    for (const part of value.value.split(",")) {
      const optionId = parseInt(part, 10);
      if (Number.isNaN(optionId)) {
        console.log(
          `- Place ${placeId}: ignoring non-numeric parameter value "${part}"`,
        );
      } else {
        options.add(optionId);
      }
    }
  }
  return Object.fromEntries(
    Object.entries(parameters).map(([key, set]) => [key, [...set]]),
  );
};

async function buildPlaceObject(
  place: Place,
  placeParameterValues: PlaceParameterValue[],
) {
  const placeCategories = await db.query.placeCategory.findMany({
    where: eq(schema.placeCategory.placeId, place.id),
  });

  const categories =
    placeCategories.length > 0
      ? await db.query.category.findMany({
          where: inArray(
            schema.category.id,
            placeCategories.map((placeCategory) => placeCategory.categoryId),
          ),
        })
      : [];

  const address = place.addressId
    ? await db.query.address.findFirst({
        where: eq(schema.address.id, place.addressId),
      })
    : undefined;
  const town = address?.townId
    ? await db.query.town.findFirst({
        where: eq(schema.town.id, address.townId),
      })
    : undefined;
  const district = town?.districtId
    ? await db.query.district.findFirst({
        where: eq(schema.district.id, town.districtId),
      })
    : undefined;
  const county = district?.countyId
    ? await db.query.county.findFirst({
        where: eq(schema.county.id, district.countyId),
      })
    : undefined;

  const alias = await db.query.alias.findFirst({
    columns: { path: true },
    where: and(
      eq(schema.alias.paramId, String(place.id)),
      eq(schema.alias.presenter, "Place:default"),
    ),
  });
  if (!alias) {
    throw new Error(`Place ${place.id} has no URL alias`);
  }

  return {
    alias: place.alias,
    name: place.name,
    shortDescriptionHtml: splitTopLevelElements(
      stripImages(place.shortDescription),
    ),
    descriptionHtml: splitTopLevelElements(stripImages(place.description)),
    email: place.publicEmail,
    address: address
      ? { id: address.id, street: address.street, postcode: address.postcode }
      : null,
    town: town ? { id: town.id, code: town.code, name: town.name } : null,
    district: district
      ? { id: district.id, code: district.code, name: district.name }
      : null,
    county: county
      ? { id: county.id, code: county.code, name: county.name }
      : null,
    categories: categories.map((category) => ({
      alias: category.alias,
      name: category.name,
      color: category.color,
      sortOrder: category.sortOrder,
    })),
    _geoloc:
      place.locationLat !== null && place.locationLng !== null
        ? { lat: place.locationLat, lng: place.locationLng }
        : null,
    parameters: buildPlaceParameters(place.id, placeParameterValues),
    path: alias.path,
  };
}

async function indexPlaces(singleId: string | null) {
  console.log("Syncing places");

  const parameters = await db.query.parameter.findMany();

  await client.setSettings({
    indexName: "places",
    indexSettings: {
      attributesForFaceting: [
        "categories.alias",
        "county.code",
        "county.name",
        "district.code",
        "town.code",
        ...parameters.map((parameter) => `parameters.${parameter.id}`),
      ],
    },
  });

  const placeParameterValues = await db.query.placeParameterValue.findMany();

  if (singleId) {
    const id = parseInt(singleId, 10);
    const place = await db.query.place.findFirst({
      where: and(eq(schema.place.id, id), eq(schema.place.active, true)),
    });
    const body = place
      ? await buildPlaceObject(place, placeParameterValues)
      : null;
    await syncSingle("places", singleId, body);
    return;
  }

  const places = await db.query.place.findMany({
    where: eq(schema.place.active, true),
  });

  const objects = [];
  for (const place of places) {
    objects.push({
      objectID: String(place.id),
      ...(await buildPlaceObject(place, placeParameterValues)),
    });
    console.log(`- Built ID ${place.id}`);
  }
  await replaceAll("places", objects);
}

// ----- places_categories -----

const buildPlaceCategoryObject = (category: Category) => ({
  alias: category.alias,
  name: category.name,
  descriptionHtml: splitTopLevelElements(stripImages(category.description)),
  color: category.color,
  sortOrder: category.sortOrder,
});

async function indexPlacesCategories(singleId: string | null) {
  console.log("Syncing places_categories");

  // Only categories the PHP app shows to visitors.
  const visibleWhere = and(
    eq(schema.category.active, true),
    eq(schema.category.hiddenForUsers, false),
  );

  if (singleId) {
    const id = parseInt(singleId, 10);
    const category = await db.query.category.findFirst({
      where: and(eq(schema.category.id, id), visibleWhere),
    });
    const body = category ? buildPlaceCategoryObject(category) : null;
    await syncSingle("places_categories", singleId, body);
    return;
  }

  const categories = await db.query.category.findMany({
    where: visibleWhere,
  });
  const objects = categories.map((category) => {
    console.log(`- Built ID ${category.id}`);
    return {
      objectID: String(category.id),
      ...buildPlaceCategoryObject(category),
    };
  });
  await replaceAll("places_categories", objects);
}

const indexers: Record<IndexType, (id: string | null) => Promise<void>> = {
  guides_categories: indexGuidesCategories,
  guides_journeys: indexGuidesJourneys,
  places: indexPlaces,
  places_categories: indexPlacesCategories,
};

async function main() {
  const { type, id } = parseArgs();

  if (type) {
    await indexers[type](id);
  } else {
    for (const t of VALID_TYPES) {
      await indexers[t](null);
    }
  }

  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
