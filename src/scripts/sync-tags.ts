import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

import { tagsSchema, type Tags } from "~/content/schemas";

/**
 * Sends the shared vocabulary in `content/tags.yaml` (event types, regions, age
 * groups) to kompasio-core, `PUT /v1/sync/tags` (plan P9). The core keeps tags
 * that disappear from the file as inactive, so nothing stored loses its tag.
 *
 * Usage: CORE_API_URL=https://api.kompasio.sk CORE_SYNC_KEY=kc_… \
 *          tsx src/scripts/sync-tags.ts
 *
 * The key comes from `cli create-api-key --scopes sync` in the core.
 */

export interface SyncTag {
  key: string;
  namespace: string;
  label: string;
  sortOrder: number;
}

/** One entry per tag, in the file's order within each namespace. */
export const toSyncPayload = (tags: Tags): SyncTag[] =>
  tags.namespaces.flatMap((namespace) =>
    namespace.tags.map((tag, index) => ({
      key: tag.key,
      namespace: namespace.key,
      label: tag.label,
      sortOrder: index + 1,
    })),
  );

const main = async () => {
  const apiUrl = process.env["CORE_API_URL"]?.replace(/\/+$/, "");
  const key = process.env["CORE_SYNC_KEY"];
  if (!apiUrl || !key) {
    throw new Error("CORE_API_URL and CORE_SYNC_KEY are required");
  }
  const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../..",
  );
  const raw: unknown = parse(
    await fs.readFile(path.join(root, "content/tags.yaml"), "utf8"),
  );
  const payload = toSyncPayload(tagsSchema.parse(raw));
  const response = await fetch(`${apiUrl}/v1/sync/tags`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Sync failed: ${response.status} ${body}`);
  }
  console.log(`Synced ${payload.length} tags: ${body}`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
