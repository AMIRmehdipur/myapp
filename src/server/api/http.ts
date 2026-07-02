/**
 * API helpers: input validation, safe async handlers, uniform error responses and
 * request-scoped logging. No route swallows errors silently; every failure produces a
 * structured, user-friendly response and a log entry (spec: no silent failures).
 */

import type { Request, Response, NextFunction, RequestHandler } from "express";
import { createLogger } from "../infra/logger";

const log = createLogger("api");

let requestSeq = 0;

/** Typed API error carrying an HTTP status and a user-facing message. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public code = "error") {
    super(message);
    this.name = "ApiError";
  }
}

/** Wrap an async handler so thrown/rejected errors are routed to the error middleware. */
export function asyncHandler(fn: (req: Request, res: Response) => Promise<void>): RequestHandler {
  return (req, res, next) => {
    fn(req, res).catch(next);
  };
}

/** Attach a short request id + access log to each request. */
export const requestLogger: RequestHandler = (req, res, next) => {
  const id = (++requestSeq).toString(36);
  (req as any).reqId = id;
  const started = Date.now();
  res.on("finish", () => {
    log.info("request", {
      reqId: id,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      ms: Date.now() - started,
    });
  });
  next();
};

/** Extract the caller-provided Gemini key from the request header (never logged). */
export function clientKey(req: Request): string | undefined {
  const k = req.headers["x-gemini-api-key"];
  return typeof k === "string" && k.trim().length > 0 ? k.trim() : undefined;
}

// -------- validation primitives --------

export function requireString(body: any, field: string, maxLen = 200): string {
  const v = body?.[field];
  if (typeof v !== "string" || v.trim().length === 0) {
    throw new ApiError(400, `Field "${field}" is required.`, "validation");
  }
  if (v.length > maxLen) throw new ApiError(400, `Field "${field}" is too long.`, "validation");
  return v.trim();
}

export function optString(body: any, field: string, maxLen = 200): string | undefined {
  const v = body?.[field];
  if (v == null) return undefined;
  if (typeof v !== "string") throw new ApiError(400, `Field "${field}" must be a string.`, "validation");
  return v.slice(0, maxLen);
}

export function optNumber(body: any, field: string): number | undefined {
  const v = body?.[field];
  if (v == null) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new ApiError(400, `Field "${field}" must be a number.`, "validation");
  return n;
}

export function optBool(body: any, field: string): boolean | undefined {
  const v = body?.[field];
  if (v == null) return undefined;
  return v === true || v === "true";
}

export function lang(body: any): "en" | "fa" {
  return body?.lang === "fa" ? "fa" : "en";
}

/** Terminal error-handling middleware. Must be registered last. */
export function errorMiddleware(err: any, req: Request, res: Response, _next: NextFunction): void {
  const reqId = (req as any).reqId;
  if (err instanceof ApiError) {
    log.warn("API error", { reqId, status: err.status, code: err.code, message: err.message });
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  // Map known AI errors to friendly messages.
  const name = err?.name || "";
  if (name === "AiUnavailableError") {
    log.warn("AI unavailable", { reqId });
    res.status(503).json({ error: err.message, code: "ai_unavailable" });
    return;
  }
  if (name === "AiRequestError") {
    log.error("AI request failed", { reqId, message: err?.message });
    res.status(502).json({ error: err.message || "AI request failed", code: "ai_error" });
    return;
  }
  log.error("Unhandled API error", { reqId, message: err?.message, stack: err?.stack });
  res.status(500).json({ error: "Internal server error. Please try again.", code: "internal" });
}
