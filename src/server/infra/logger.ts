/**
 * Structured logging for MMIS.
 *
 * Every meaningful event — API requests, sync runs, scraper attempts, AI calls and
 * DB errors — flows through here. Output goes to:
 *   1. the console (dev-friendly, level-coloured),
 *   2. a rotating log file, and
 *   3. an in-DB ring buffer (queryable from the UI).
 *
 * Secrets (API keys, tokens) are automatically redacted so they never leak to any sink.
 */

import fs from "fs";
import path from "path";
import { config } from "../config";
import type { ILogger, LogLevel, LogFields } from "../core/contracts";

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

// Keys whose values must never be written to any log sink.
const SECRET_KEY_PATTERN = /(api[-_]?key|authorization|token|secret|password|x-gemini-api-key)/i;
// Google API keys look like "AIza..."; redact anywhere they appear in a string.
const GOOGLE_KEY_PATTERN = /AIza[0-9A-Za-z_\-]{10,}/g;

function redactValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.replace(GOOGLE_KEY_PATTERN, "AIza***REDACTED***");
  }
  if (Array.isArray(value)) return value.map(redactValue);
  if (value && typeof value === "object") return redactFields(value as LogFields);
  return value;
}

function redactFields(fields: LogFields): LogFields {
  const out: LogFields = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = SECRET_KEY_PATTERN.test(k) ? "***REDACTED***" : redactValue(v);
  }
  return out;
}

/** Optional sink that also persists logs into SQLite. Wired in after the DB is ready. */
export interface LogSink {
  write(entry: {
    ts: number;
    level: LogLevel;
    scope: string;
    message: string;
    fields?: LogFields;
  }): void;
}

class FileWriter {
  private stream: fs.WriteStream | null = null;
  private bytesWritten = 0;

  constructor(private readonly filePath: string, private readonly maxBytes: number) {
    this.open();
  }

  private open() {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      try {
        this.bytesWritten = fs.statSync(this.filePath).size;
      } catch {
        this.bytesWritten = 0;
      }
      this.stream = fs.createWriteStream(this.filePath, { flags: "a" });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[logger] Failed to open log file:", err);
      this.stream = null;
    }
  }

  private rotate() {
    try {
      this.stream?.end();
      const rotated = `${this.filePath}.1`;
      try {
        fs.rmSync(rotated, { force: true });
      } catch {
        /* ignore */
      }
      fs.renameSync(this.filePath, rotated);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[logger] Log rotation failed:", err);
    } finally {
      this.bytesWritten = 0;
      this.open();
    }
  }

  write(line: string) {
    if (!this.stream) return;
    const buf = line + "\n";
    this.bytesWritten += Buffer.byteLength(buf);
    this.stream.write(buf);
    if (this.bytesWritten >= this.maxBytes) this.rotate();
  }
}

class Logger implements ILogger {
  constructor(
    private readonly scope: string,
    private readonly base: LogFields,
    private readonly ctx: LoggerContext
  ) {}

  private emit(level: LogLevel, message: string, fields?: LogFields) {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.ctx.minLevel]) return;

    const merged = { ...this.base, ...(fields || {}) };
    const safe = redactFields(merged);
    const ts = Date.now();

    if (config.logging.toConsole) {
      const time = new Date(ts).toISOString();
      const head = `${time} ${level.toUpperCase().padEnd(5)} [${this.scope}] ${message}`;
      const tail = Object.keys(safe).length ? " " + safeStringify(safe) : "";
      const out = head + tail;
      if (level === "error") console.error(out);
      else if (level === "warn") console.warn(out);
      else console.log(out);
    }

    if (config.logging.toFile) {
      this.ctx.file?.write(
        safeStringify({ ts, level, scope: this.scope, message, ...safe })
      );
    }

    if (this.ctx.sink) {
      try {
        this.ctx.sink.write({ ts, level, scope: this.scope, message, fields: safe });
      } catch {
        // Never let a logging sink failure break the request path.
      }
    }
  }

  debug(msg: string, fields?: LogFields) {
    this.emit("debug", msg, fields);
  }
  info(msg: string, fields?: LogFields) {
    this.emit("info", msg, fields);
  }
  warn(msg: string, fields?: LogFields) {
    this.emit("warn", msg, fields);
  }
  error(msg: string, fields?: LogFields) {
    this.emit("error", msg, fields);
  }

  child(scope: string, base?: LogFields): ILogger {
    return new Logger(`${this.scope}:${scope}`, { ...this.base, ...(base || {}) }, this.ctx);
  }
}

function safeStringify(obj: unknown): string {
  try {
    return JSON.stringify(obj, (_k, v) => (v instanceof Error ? { message: v.message, stack: v.stack } : v));
  } catch {
    return String(obj);
  }
}

interface LoggerContext {
  minLevel: LogLevel;
  file: FileWriter | null;
  sink: LogSink | null;
}

const sharedContext: LoggerContext = {
  minLevel: config.logging.level,
  file: config.logging.toFile ? new FileWriter(config.paths.logFile, config.logging.maxFileBytes) : null,
  sink: null,
};

/** Attach a DB sink after the database has initialised. */
export function attachLogSink(sink: LogSink): void {
  sharedContext.sink = sink;
}

/** Root logger. Use `.child(scope)` to derive scoped loggers per module/request. */
export const logger: ILogger = new Logger("mmis", {}, sharedContext);

export function createLogger(scope: string, base?: LogFields): ILogger {
  return logger.child(scope, base);
}
