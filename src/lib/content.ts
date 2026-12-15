import { getEntry, type CollectionEntry } from "astro:content";

type SingletonCollection =
  | "global"
  | "landing"
  | "guides"
  | "contact"
  | "donate"
  | "vop"
  | "gdpr"
  | "footer"
  | "tags"
  | "onboarding";

/**
 * Loads a single-file content collection (`content/<name>.yaml`).
 *
 * Every singleton is required for the site to build, so a missing file is a
 * hard error rather than an `undefined` that each page would have to handle.
 */
export const getSingleton = async <C extends SingletonCollection>(
  collection: C,
): Promise<CollectionEntry<C>> => {
  const entry = (await getEntry(collection, collection)) as
    CollectionEntry<C> | undefined;
  if (!entry) {
    throw new Error(`Missing content file content/${collection}.yaml`);
  }
  return entry;
};
