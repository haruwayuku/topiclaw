import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

let dbInstance: ReturnType<typeof drizzle> | null = null;

export function getDb(dbPath?: string) {
  if (dbInstance) return dbInstance;
  const path = dbPath || process.env.DATABASE_URL?.replace("file:", "") || "./data.db";
  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  dbInstance = drizzle(sqlite, { schema });
  return dbInstance;
}

// For tests — reset connection
export function resetDb() {
  dbInstance = null;
}
