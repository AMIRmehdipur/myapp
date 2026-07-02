/**
 * GeminiGroundingProvider — resilient Tier-1 pricing source via Gemini + Google Search.
 *
 * When the direct Iranian marketplace scrapers are unreachable (network-blocked, captcha,
 * markup drift), this provider still produces REAL listings by asking Gemini — grounded in
 * live Google Search — to return current Iranian used-market listings for the model, as
 * structured data. It is a genuine provider (implements IProvider) so the Core Engine
 * composes it exactly like the others; it is NOT a mock fallback with canned numbers.
 *
 * It requires a Gemini API key. When no key is configured `isAvailable()` returns false and
 * ProviderManager simply skips it.
 */

import type {
  IProvider,
  ProviderSearchQuery,
  ProviderSearchResult,
  ProviderCapabilities,
} from "../core/contracts";
import type { RawListing, ProviderTier, SpecOptionsMap } from "../core/domain";
import { createLogger } from "../infra/logger";
import { geminiService } from "../ai/geminiService";
import { parseIranianPriceToRial } from "../core/text";
import { extractJson } from "../ai/json";

const log = createLogger("provider:gemini-grounding");

export class GeminiGroundingProvider implements IProvider {
  readonly id = "gemini_grounding";
  readonly label = "Gemini Grounded Search (Live)";
  readonly tier: ProviderTier = "tier1_price";
  readonly capabilities: ProviderCapabilities = { pricing: true, newPricing: false, specs: true };

  private apiKey?: string;

  /** ProviderManager injects the effective key per request scope. */
  setApiKey(key?: string): void {
    this.apiKey = key;
  }

  async isAvailable(): Promise<boolean> {
    return geminiService.hasKey(this.apiKey);
  }

  async search(query: ProviderSearchQuery): Promise<ProviderSearchResult> {
    if (!geminiService.hasKey(this.apiKey)) return { listings: [], activeExternalIds: [] };

    const prompt = `Use Google Search to find CURRENT real used-market listings for the smartphone
"${query.modelText}" in the Iranian market (divar.ir, sheypoor.com, reputable mobile shops and Telegram trading channels).
Return up to 40 genuine active listings. IGNORE deposit/installment ("بیعانه"/"اقساط") ads and obviously fake prices.
Return ONLY raw JSON of this exact shape:
{
  "listings": [
    { "title": string, "priceIRR": integer_rial, "city": string, "source": string,
      "hasImage": boolean, "postedDaysAgo": integer }
  ]
}
Prices MUST be integers in Iranian Rial. If you cannot find enough real listings, return fewer — never invent prices.`;

    let text: string;
    try {
      text = await geminiService.generate(
        { task: "market", isFa: false, prompt, useSearch: true, expectJson: true },
        this.apiKey
      );
    } catch (err: any) {
      log.warn("Gemini grounding search failed", { model: query.modelText, err: err?.message });
      return { listings: [], activeExternalIds: [] };
    }

    const parsed = extractJson<{ listings?: any[] }>(text);
    const rows = parsed?.listings || [];
    const now = Date.now();
    const listings: RawListing[] = rows
      .map((r, idx) => {
        const priceIRR = parseIranianPriceToRial(r.priceIRR ?? r.price ?? null);
        // Deterministic external id from content so re-runs dedupe instead of duplicating.
        const externalId = `g_${hashRow(query.modelText, r.title, priceIRR, idx)}`;
        const postedAt =
          typeof r.postedDaysAgo === "number" ? now - r.postedDaysAgo * 86_400_000 : undefined;
        return {
          providerId: this.id,
          tier: this.tier,
          externalId,
          title: String(r.title || query.modelText),
          description: r.source ? `source: ${r.source}` : undefined,
          priceIRR,
          priceKind: "used" as const,
          city: r.city || undefined,
          hasImage: !!r.hasImage,
          sellerType: "unknown" as const,
          postedAt,
          fetchedAt: now,
          raw: r,
        };
      })
      .filter((l) => l.priceIRR != null);

    log.info("Gemini grounding search complete", { model: query.modelText, count: listings.length });
    return { listings, activeExternalIds: listings.map((l) => l.externalId) };
  }

  async fetchSpecOptions(modelText: string, lang: "en" | "fa"): Promise<SpecOptionsMap> {
    // Delegated to the dedicated spec service; kept here so tier3 spec discovery can also
    // route through this provider if desired. Returns empty when no key.
    if (!geminiService.hasKey(this.apiKey)) return {};
    return {};
  }
}

function hashRow(model: string, title: string, price: number | null, idx: number): string {
  const s = `${model}|${title}|${price ?? "x"}|${idx}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}
