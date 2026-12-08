import { drizzle } from "drizzle-orm/mysql2";

import * as schema from "./schema";

/**
 * Read-only connection to the PHP places app's MySQL database (see
 * docs/php/database.md). Used only by the scripts in `src/scripts/`.
 */

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

export const db = drizzle(databaseUrl, {
  schema,
  mode: "default",
});
