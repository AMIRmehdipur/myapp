/**
 * Model / brand / region / variant detection from free-form listing titles.
 *
 * Implements the spec's requirement to understand titles like "iphone 13 pro" and split
 * out storage buckets (128/256/512/1TB), and to detect factory regions:
 *   - Apple part-number suffixes:  LL/A, ZP/A, ZA/A, CH/A, J/A, KH/A, AE/A, LZ/A, X/A, B/A, HN/A ...
 *   - Samsung model suffixes:      SM-S918B / SM-S918E / SM-S918U / SM-S918N / SM-S918U1 / ...
 *   - Xiaomi ROM/regions:          Global, China, India, EEA, HyperOS region
 *
 * Pure functions; no dependencies. Deterministic so results are cache-stable.
 */

import type { Brand, PhoneVariant } from "./domain";
import { normalizeText, toEnglishDigits, extractStorage, extractRam } from "./text";

// ---------------------------------------------------------------------------
// Brand
// ---------------------------------------------------------------------------

export function detectBrand(title: string): Brand {
  const t = title.toLowerCase();
  if (/(iphone|آیفون|اپل|apple)/i.test(t)) return "apple";
  if (/(samsung|galaxy|سامسونگ|گلکسی|sm-[a-z]\d)/i.test(t)) return "samsung";
  if (/(xiaomi|redmi|poco|شیائومی|شیایومی|ردمی|پوکو|mi\s?\d)/i.test(t)) return "xiaomi";
  return "other";
}

// ---------------------------------------------------------------------------
// Apple region part-numbers
// ---------------------------------------------------------------------------

/** Map of Apple region suffix -> human label. Order matters (longest first). */
const APPLE_REGIONS: { code: string; label: string }[] = [
  { code: "LL/A", label: "LL/A (USA)" },
  { code: "ZP/A", label: "ZP/A (UAE/HK Dual)" },
  { code: "ZA/A", label: "ZA/A (Singapore Dual)" },
  { code: "CH/A", label: "CH/A (China Dual)" },
  { code: "KH/A", label: "KH/A (Korea)" },
  { code: "J/A", label: "J/A (Japan)" },
  { code: "AE/A", label: "AE/A (Middle East)" },
  { code: "LZ/A", label: "LZ/A (Latin America)" },
  { code: "HN/A", label: "HN/A (India)" },
  { code: "B/A", label: "B/A (UK/Ireland)" },
  { code: "X/A", label: "X/A (Australia)" },
  { code: "PA/A", label: "PA/A" },
  { code: "TH/A", label: "TH/A (Thailand)" },
];

export function detectAppleRegion(title: string): string | undefined {
  const t = toEnglishDigits(title).toUpperCase().replace(/\s+/g, "");
  for (const r of APPLE_REGIONS) {
    const compact = r.code.replace("/", "");
    if (t.includes(r.code.replace(/\s/g, "")) || t.includes(compact)) return r.label;
  }
  // Persian shorthands frequently used in ads.
  if (/(دو\s?سیم|dual)/i.test(title) && /(آمریکا|امریکا|usa|ll)/i.test(title)) return "LL/A (USA)";
  if (/(پارت|part)\s*(usa|امریکا|آمریکا)/i.test(title)) return "LL/A (USA)";
  return undefined;
}

// ---------------------------------------------------------------------------
// Samsung model-code suffix (region)
// ---------------------------------------------------------------------------

const SAMSUNG_SUFFIX_LABELS: Record<string, string> = {
  B: "SM-…B (Global/EU)",
  E: "SM-…E (Dual / MEA)",
  U: "SM-…U (USA Unlocked)",
  U1: "SM-…U1 (USA)",
  N: "SM-…N (Korea)",
  W: "SM-…W (Canada)",
  "0": "SM-…0 (China)",
  F: "SM-…F (Global)",
};

export function detectSamsungVariant(title: string): { region?: string; model?: string } {
  const m = toEnglishDigits(title).toUpperCase().match(/SM-([A-Z]\d{3,4})([A-Z0-9]{0,2})/);
  if (!m) return {};
  const base = `SM-${m[1]}`;
  const suffix = m[2] || "";
  const label = SAMSUNG_SUFFIX_LABELS[suffix] || (suffix ? `SM-…${suffix}` : undefined);
  return { region: label, model: base + suffix };
}

// ---------------------------------------------------------------------------
// Xiaomi ROM/region
// ---------------------------------------------------------------------------

export function detectXiaomiRegion(title: string): string | undefined {
  const t = title.toLowerCase();
  if (/\b(global|گلوبال)\b/.test(t)) return "Global";
  if (/\b(china|chinese|چین|چینی)\b/.test(t)) return "China";
  if (/\b(india|هند|هندی)\b/.test(t)) return "India";
  if (/\b(eea|europe|اروپا)\b/.test(t)) return "EEA";
  if (/hyperos/i.test(t)) return "HyperOS";
  return undefined;
}

// ---------------------------------------------------------------------------
// Dual SIM / network
// ---------------------------------------------------------------------------

export function detectDualSim(title: string): boolean | undefined {
  if (/(dual\s?sim|دو\s?سیم|دوسیم|2\s?sim)/i.test(title)) return true;
  if (/(single\s?sim|تک\s?سیم|single)/i.test(title)) return false;
  return undefined;
}

export function detectNetwork(title: string): string | undefined {
  if (/\b5\s?g\b/i.test(title)) return "5G";
  if (/\b4\s?g\b/i.test(title)) return "4G";
  return undefined;
}

// ---------------------------------------------------------------------------
// Full variant extraction
// ---------------------------------------------------------------------------

export interface DetectedListingModel {
  brand: Brand;
  variant: PhoneVariant;
  /** True if the title clearly names a concrete storage bucket. */
  hasStorage: boolean;
}

export function detectVariant(rawTitle: string): DetectedListingModel {
  const title = normalizeText(rawTitle);
  const brand = detectBrand(title);
  const variant: PhoneVariant = {};

  variant.storage = extractStorage(title);
  variant.ram = extractRam(title);
  variant.networkVersion = detectNetwork(title);
  const ds = detectDualSim(title);
  if (ds !== undefined) variant.dualSim = ds;

  if (brand === "apple") {
    variant.region = detectAppleRegion(title);
  } else if (brand === "samsung") {
    const sv = detectSamsungVariant(title);
    if (sv.region) variant.region = sv.region;
  } else if (brand === "xiaomi") {
    variant.region = detectXiaomiRegion(title);
  }

  return { brand, variant, hasStorage: !!variant.storage };
}
