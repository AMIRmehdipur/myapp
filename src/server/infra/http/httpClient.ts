/**
 * Resilient HTTP client for providers/scrapers.
 *
 * Wraps the global fetch (Node 22) with:
 *   - per-request timeout (AbortController),
 *   - intelligent retry with exponential backoff + jitter on transient failures,
 *   - honouring Retry-After on 429,
 *   - per-host minimum request spacing (politeness / rate-limit avoidance),
 *   - safe JSON/text parsing that never throws to the caller unguarded.
 *
 * Providers depend on this, not on fetch directly, so retry/rate-limit policy is uniform.
 */

import { config } from "../../config";
import { createLogger } from "../logger";
import type { ILogger } from "../../core/contracts";

const log = createLogger("http");

export interface HttpRequest {
  url: string;
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: unknown; // object -> JSON; string -> sent as-is
  timeoutMs?: number;
  maxRetries?: number;
  /** Logical host key for rate-limit spacing (defaults to URL host). */
  hostKey?: string;
}

export interface HttpResponse<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  text: string;
  error?: string;
}

const lastRequestAt = new Map<string, number>();

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** Deterministic-ish jitter without Math.random (kept small & bounded). */
let jitterSeed = 1;
function jitter(maxMs: number): number {
  jitterSeed = (jitterSeed * 1103515245 + 12345) & 0x7fffffff;
  return jitterSeed % Math.max(1, maxMs);
}

async function respectSpacing(hostKey: string): Promise<void> {
  const min = config.http.minRequestSpacingMs;
  const last = lastRequestAt.get(hostKey) || 0;
  const wait = last + min - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequestAt.set(hostKey, Date.now());
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

export async function httpRequest<T = unknown>(
  req: HttpRequest,
  logger: ILogger = log
): Promise<HttpResponse<T>> {
  const method = req.method || "GET";
  const timeoutMs = req.timeoutMs ?? config.http.timeoutMs;
  const maxRetries = req.maxRetries ?? config.http.maxRetries;
  const hostKey = req.hostKey || hostOf(req.url);

  const headers: Record<string, string> = {
    "User-Agent": config.http.userAgent,
    Accept: "application/json, text/plain, */*",
    ...(req.headers || {}),
  };

  let bodyStr: string | undefined;
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      bodyStr = req.body;
    } else {
      bodyStr = JSON.stringify(req.body);
      headers["Content-Type"] = headers["Content-Type"] || "application/json";
    }
  }

  let attempt = 0;
  let lastError = "";

  while (attempt <= maxRetries) {
    attempt += 1;
    await respectSpacing(hostKey);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = Date.now();
    try {
      const res = await fetch(req.url, {
        method,
        headers,
        body: bodyStr,
        signal: controller.signal,
      });
      clearTimeout(timer);
      const text = await res.text();

      if (!res.ok) {
        if (RETRYABLE_STATUS.has(res.status) && attempt <= maxRetries) {
          const retryAfter = Number(res.headers.get("retry-after"));
          const backoff = Number.isFinite(retryAfter)
            ? retryAfter * 1000
            : config.http.retryBaseDelayMs * 2 ** (attempt - 1) + jitter(300);
          logger.warn("HTTP retryable status; backing off", {
            url: req.url,
            status: res.status,
            attempt,
            backoffMs: backoff,
          });
          await sleep(backoff);
          continue;
        }
        logger.warn("HTTP non-OK response", { url: req.url, status: res.status, ms: Date.now() - startedAt });
        return { ok: false, status: res.status, data: null, text, error: `HTTP ${res.status}` };
      }

      let data: T | null = null;
      try {
        data = text ? (JSON.parse(text) as T) : null;
      } catch {
        data = null; // non-JSON body; caller can use `.text`
      }
      logger.debug("HTTP ok", { url: req.url, status: res.status, ms: Date.now() - startedAt });
      return { ok: true, status: res.status, data, text };
    } catch (err: any) {
      clearTimeout(timer);
      lastError = err?.name === "AbortError" ? `timeout after ${timeoutMs}ms` : String(err?.message || err);
      if (attempt <= maxRetries) {
        const backoff = config.http.retryBaseDelayMs * 2 ** (attempt - 1) + jitter(300);
        logger.warn("HTTP request failed; retrying", { url: req.url, attempt, error: lastError, backoffMs: backoff });
        await sleep(backoff);
        continue;
      }
    }
  }

  logger.error("HTTP request exhausted retries", { url: req.url, error: lastError });
  return { ok: false, status: 0, data: null, text: "", error: lastError || "request failed" };
}
