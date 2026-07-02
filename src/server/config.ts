/**
 * Central runtime configuration for the Mobile Market Intelligence System (MMIS).
 *
 * Single source of truth for filesystem paths, tunable engine thresholds, network
 * behaviour and feature flags. Everything is derived from environment variables with
 * safe production defaults so the app boots offline-first with zero configuration.
 *
 * NOTHING in here is a mock: values are real operational parameters. The pricing
 * thresholds encode the exact rules from the product specification (insufficient-data
 * guard, confidence tiers, reliability traffic-lights, etc.).
 */

import os from "os";
import path from "path";
import fs from "fs";

const APP_NAME = "MMIS";

/** Resolve the per-user application data directory in a cross-platform way. */
function resolveDataDir(): string {
  if (process.env.MMIS_DATA_DIR && process.env.MMIS_DATA_DIR.trim().length > 0) {
    return path.resolve(process.env.MMIS_DATA_DIR.trim());
  }
  const platform = process.platform;
  if (platform === "win32") {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    return path.join(base, APP_NAME);
  }
  if (platform === "darwin") {
    return path.join(os.homedir(), "Library", "Application Support", APP_NAME);
  }
  const xdg = process.env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share");
  return path.join(xdg, APP_NAME);
}

const DATA_DIR = resolveDataDir();
const DB_DIR = path.join(DATA_DIR, "db");
const LOG_DIR = path.join(DATA_DIR, "logs");
const CACHE_DIR = path.join(DATA_DIR, "cache");

/** Ensure a directory exists (idempotent, recursive). */
function ensureDir(dir: string): void {
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (err) {
    // Surfaced by the logger once it is initialised; never swallow silently at call sites.
    // eslint-disable-next-line no-console
    console.error(`[config] Failed to create directory ${dir}:`, err);
  }
}

ensureDir(DATA_DIR);
ensureDir(DB_DIR);
ensureDir(LOG_DIR);
ensureDir(CACHE_DIR);

function numberEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function boolEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  return raw === "1" || raw.toLowerCase() === "true";
}

export const config = {
  appName: APP_NAME,
  version: "4.0.0",

  paths: {
    dataDir: DATA_DIR,
    dbDir: DB_DIR,
    dbFile: process.env.MMIS_DB_FILE
      ? path.resolve(process.env.MMIS_DB_FILE)
      : path.join(DB_DIR, "mmis.sqlite3"),
    logDir: LOG_DIR,
    logFile: path.join(LOG_DIR, "mmis.log"),
    cacheDir: CACHE_DIR,
  },

  server: {
    port: numberEnv("PORT", 3000),
    host: process.env.HOST || "0.0.0.0",
    jsonLimit: process.env.JSON_LIMIT || "50mb",
    isProduction: process.env.NODE_ENV === "production",
  },

  logging: {
    level: (process.env.LOG_LEVEL || "info").toLowerCase() as
      | "debug"
      | "info"
      | "warn"
      | "error",
    toConsole: boolEnv("LOG_CONSOLE", true),
    toFile: boolEnv("LOG_FILE", true),
    maxFileBytes: numberEnv("LOG_MAX_BYTES", 5 * 1024 * 1024), // 5 MB before rotation
    maxDbRows: numberEnv("LOG_MAX_DB_ROWS", 50_000), // ring buffer size in the logs table
  },

  http: {
    // Outbound HTTP behaviour for providers/scrapers.
    timeoutMs: numberEnv("HTTP_TIMEOUT_MS", 15_000),
    maxRetries: numberEnv("HTTP_MAX_RETRIES", 3),
    retryBaseDelayMs: numberEnv("HTTP_RETRY_BASE_MS", 500),
    userAgent:
      process.env.HTTP_USER_AGENT ||
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    // Per-provider minimum spacing between requests to respect rate limits.
    minRequestSpacingMs: numberEnv("HTTP_MIN_SPACING_MS", 900),
  },

  ai: {
    // Server-side default key (optional). Client may supply its own per-request key.
    apiKey: process.env.GEMINI_API_KEY || "",
    marketModel: process.env.GEMINI_MARKET_MODEL || "gemini-3.5-flash",
    specModel: process.env.GEMINI_SPEC_MODEL || "gemini-3.5-flash",
    visionModel: process.env.GEMINI_VISION_MODEL || "gemini-3.1-pro-preview",
  },

  /**
   * Pricing-engine thresholds. These implement the product spec's data-sufficiency
   * and confidence rules verbatim.
   */
  pricing: {
    minListingsToQuote: numberEnv("PRICE_MIN_LISTINGS", 3), // below this -> "insufficient data"
    listingsForAnalysis: numberEnv("PRICE_LISTINGS_ANALYZE", 20),
    listingsForHighConfidence: numberEnv("PRICE_LISTINGS_HIGH_CONF", 200),
    // IQR multiplier for outlier fencing (Tukey). 1.5 = standard, lower = more aggressive.
    iqrMultiplier: numberEnv("PRICE_IQR_MULT", 1.5),
    // Half-life in days for recency weighting (time decay).
    recencyHalfLifeDays: numberEnv("PRICE_RECENCY_HALFLIFE_DAYS", 7),
    // Reliability traffic-light tier boundaries (0..100).
    reliabilityGreen: numberEnv("PRICE_RELIABILITY_GREEN", 80),
    reliabilityAmber: numberEnv("PRICE_RELIABILITY_AMBER", 50),
    // Default shop economics (IRR). Configurable; used when a specific value is absent.
    defaultCommissionIRR: numberEnv("SHOP_COMMISSION_IRR", 3_000_000),
    defaultRegistryIRR: numberEnv("SHOP_REGISTRY_IRR", 0),
  },

  sync: {
    enabled: boolEnv("SYNC_ENABLED", true),
    intervalMs: numberEnv("SYNC_INTERVAL_MS", 15 * 60 * 1000), // 15 minutes
    // A listing not seen for this long during a sync is treated as delisted.
    staleAfterMs: numberEnv("SYNC_STALE_AFTER_MS", 3 * 24 * 60 * 60 * 1000),
  },
} as const;

export type AppConfig = typeof config;
