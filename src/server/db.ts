import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/src/db/schema";
import { getEnv } from "@/src/server/env";

let client: ReturnType<typeof postgres> | undefined;
let db: ReturnType<typeof createDb> | undefined;

function createDb(sql: ReturnType<typeof postgres>) {
  return drizzle(sql, { schema });
}

/** Lazily create the Drizzle client (nothing connects until the first query). */
export function getDb() {
  if (!db) {
    client = postgres(getEnv().DATABASE_URL, { max: 10 });
    db = createDb(client);
  }
  return db;
}

export async function closeDb(): Promise<void> {
  await client?.end();
  client = undefined;
  db = undefined;
}
