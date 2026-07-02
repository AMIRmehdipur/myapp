/**
 * DB-backed log sink: persists structured logs into the `logs` table as a bounded
 * ring buffer so the UI can display recent activity. Trimming is amortised (runs
 * occasionally, not on every write) to keep the hot path cheap.
 */

import { getDb } from "./database";
import { config } from "../../config";
import type { LogSink } from "../logger";

let writeCounter = 0;

export const dbLogSink: LogSink = {
  write(entry) {
    const db = getDb();
    db.prepare(
      "INSERT INTO logs (ts, level, scope, message, fields) VALUES (?, ?, ?, ?, ?)"
    ).run(
      entry.ts,
      entry.level,
      entry.scope,
      entry.message,
      entry.fields ? JSON.stringify(entry.fields) : null
    );

    // Trim roughly every 200 writes rather than on each insert.
    if (++writeCounter % 200 === 0) {
      const max = config.logging.maxDbRows;
      db.prepare(
        `DELETE FROM logs WHERE id <= (
           SELECT id FROM logs ORDER BY id DESC LIMIT 1 OFFSET ?
         )`
      ).run(max);
    }
  },
};

export function recentLogs(limit = 200, level?: string): unknown[] {
  const db = getDb();
  if (level) {
    return db
      .prepare("SELECT ts, level, scope, message, fields FROM logs WHERE level = ? ORDER BY id DESC LIMIT ?")
      .all(level, limit);
  }
  return db
    .prepare("SELECT ts, level, scope, message, fields FROM logs ORDER BY id DESC LIMIT ?")
    .all(limit);
}
