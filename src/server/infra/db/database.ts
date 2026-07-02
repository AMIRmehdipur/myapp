/**
 * SQLite connection management (better-sqlite3).
 *
 * A single, long-lived, synchronous connection tuned for an offline-first desktop
 * workload that must scale to millions of listings:
 *   - WAL journal for concurrent reads during writes,
 *   - NORMAL synchronous for durability/speed balance,
 *   - a generous page cache and memory-mapped I/O,
 *   - foreign keys enforced.
 *
 * The connection is created lazily and reused. Migrations run once on first open.
 */

import Database from "better-sqlite3";
import type { Database as DB } from "better-sqlite3";
import { config } from "../../config";
import { createLogger } from "../logger";
import { runMigrations } from "./migrations";

const log = createLogger("db");

let db: DB | null = null;

function applyPragmas(conn: DB): void {
  conn.pragma("journal_mode = WAL");
  conn.pragma("synchronous = NORMAL");
  conn.pragma("foreign_keys = ON");
  conn.pragma("temp_store = MEMORY");
  conn.pragma("cache_size = -16000"); // ~16 MB page cache
  conn.pragma("mmap_size = 268435456"); // 256 MB memory-mapped I/O
  conn.pragma("busy_timeout = 5000");
}

/** Get the shared database connection, initialising + migrating on first call. */
export function getDb(): DB {
  if (db) return db;
  try {
    db = new Database(config.paths.dbFile);
    applyPragmas(db);
    runMigrations(db, log);
    log.info("SQLite database ready", { file: config.paths.dbFile });
    return db;
  } catch (err) {
    log.error("Failed to open SQLite database", { err, file: config.paths.dbFile });
    throw err;
  }
}

/** Run a set of writes atomically. Rolls back on any error. */
export function withTransaction<T>(fn: (conn: DB) => T): T {
  const conn = getDb();
  const tx = conn.transaction(fn);
  return tx(conn);
}

/** Close the connection (used on graceful shutdown). */
export function closeDb(): void {
  if (db) {
    try {
      db.close();
    } catch (err) {
      log.warn("Error while closing database", { err });
    } finally {
      db = null;
    }
  }
}
