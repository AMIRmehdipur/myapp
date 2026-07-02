/**
 * Spec/variant discovery service (Tier-3, specs ONLY — never Iranian pricing).
 *
 * When a model is searched, this dynamically fetches its real variants from the internet
 * via Gemini + Google Search: storage, RAM, colour, network, dual-SIM, region/part-number.
 * Nothing is predefined — everything is discovered per model. Results are persisted so the
 * next lookup is instant and works offline.
 *
 * `priceImpactPercent` here is a spec-derived RELATIVE modifier (e.g. 512GB vs 256GB),
 * NOT an Iranian market price — pricing always comes from the tier-1 price engine.
 */

import { geminiService } from "./geminiService";
import { extractJson } from "./json";
import { config } from "../config";
import { createLogger } from "../infra/logger";
import type { SpecOptionsMap, SpecFieldKey, SpecOption } from "../core/domain";

const log = createLogger("ai:spec");

const FIELDS: SpecFieldKey[] = [
  "storage",
  "ram",
  "region",
  "networkVersion",
  "color",
  "dualSim",
  "trendDirection",
  "averageSellingTime",
];

export async function fetchAllSpecOptions(
  modelName: string,
  isFa: boolean,
  apiKey?: string
): Promise<SpecOptionsMap> {
  const prompt = `Use Google Search to find all REAL, officially released configurations of "${modelName}".
Return ONLY raw JSON of this exact shape (no pricing in Iranian Rial — priceImpactPercent is a relative modifier vs the base configuration):
{
  "specs": {
    "storage":        [ { "value": "256GB", "priceImpactPercent": 0, "notes": "…", "isOfficial": true } ],
    "ram":            [ { "value": "8GB",  "priceImpactPercent": 0, "notes": "…", "isOfficial": true } ],
    "region":         [ { "value": "LL/A (USA)", "priceImpactPercent": 4, "notes": "…", "isOfficial": true } ],
    "networkVersion": [ { "value": "5G", "priceImpactPercent": 0, "notes": "…", "isOfficial": true } ],
    "color":          [ { "value": "Natural Titanium", "priceImpactPercent": 0, "notes": "…", "isOfficial": true } ],
    "dualSim":        [ { "value": "Dual Physical SIM", "priceImpactPercent": 3, "notes": "…", "isOfficial": true } ],
    "trendDirection": [ { "value": "flat", "priceImpactPercent": 0, "notes": "…" } ],
    "averageSellingTime": [ { "value": "Normal (3-5 days)", "priceImpactPercent": 0, "notes": "…" } ]
  }
}
Only include variants that genuinely exist for "${modelName}". Notes must be in ${isFa ? "Persian" : "English"}.`;

  const raw = await geminiService.generate(
    { task: "spec", isFa, prompt, useSearch: true, expectJson: true, model: config.ai.specModel },
    apiKey
  );

  const parsed = extractJson<{ specs?: Record<string, any[]> }>(raw);
  const specs = parsed?.specs || {};
  const out: SpecOptionsMap = {};

  for (const field of FIELDS) {
    const arr = specs[field];
    if (!Array.isArray(arr)) continue;
    out[field] = arr
      .filter((o) => o && o.value != null)
      .map(
        (o): SpecOption => ({
          value: String(o.value),
          priceImpactPercent: Number(o.priceImpactPercent) || 0,
          notes: o.notes ? String(o.notes) : undefined,
          isOfficial: o.isOfficial !== false,
        })
      );
  }

  log.info("Spec options fetched", { modelName, fields: Object.keys(out).length });
  return out;
}
