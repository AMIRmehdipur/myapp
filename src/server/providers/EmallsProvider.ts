/**
 * EmallsProvider — Tier 2 NEW-price reference source (emalls.ir).
 *
 * Emalls is a price-comparison engine for new products. Like Torob it is tier-2:
 * used only to anchor the depreciation curve, never as used-market pricing.
 *
 * Emalls does not expose a stable public JSON API, so this provider scrapes the
 * search results HTML and extracts product cards + prices with resilient regexes.
 */

import type {
  IProvider,
  ProviderSearchQuery,
  ProviderSearchResult,
  ProviderCapabilities,
} from "../core/contracts";
import type { RawListing, ProviderTier } from "../core/domain";
import { httpRequest } from "../infra/http/httpClient";
import { createLogger } from "../infra/logger";
import { parseIranianPriceToRial } from "../core/text";

const log = createLogger("provider:emalls");

export class EmallsProvider implements IProvider {
  readonly id = "emalls";
  readonly label = "Emalls (ایمالز - قیمت نو)";
  readonly tier: ProviderTier = "tier2_new";
  readonly capabilities: ProviderCapabilities = { pricing: false, newPricing: true, specs: false };

  async isAvailable(): Promise<boolean> {
    const res = await httpRequest(
      { url: "https://emalls.ir/", timeoutMs: 6000, maxRetries: 1, headers: { Accept: "text/html" } },
      log
    );
    return res.ok;
  }

  async search(query: ProviderSearchQuery): Promise<ProviderSearchResult> {
    const page = query.cursor ? Number(query.cursor) || 1 : 1;
    const url = `https://emalls.ir/Search/${encodeURIComponent(query.modelText)}?page=${page}`;
    const res = await httpRequest<string>(
      { url, timeoutMs: 12000, headers: { Accept: "text/html,application/xhtml+xml" } },
      log
    );
    if (!res.ok || !res.text) {
      log.warn("Emalls search failed", { model: query.modelText, status: res.status });
      return { listings: [], activeExternalIds: [] };
    }

    const listings = this.parseHtml(res.text, query.modelText);
    const hasMore = listings.length >= 20;
    log.info("Emalls search complete", { model: query.modelText, count: listings.length, page });
    return {
      listings,
      nextCursor: hasMore ? String(page + 1) : undefined,
      activeExternalIds: listings.map((l) => l.externalId),
    };
  }

  /** Extract product cards from Emalls search HTML. Tolerant of markup drift. */
  private parseHtml(html: string, modelText: string): RawListing[] {
    const now = Date.now();
    const out: RawListing[] = [];
    // Product cards link to /Product/<id>/... — capture id, title and nearby price.
    const cardRe = /href="\/Product\/(\d+)\/[^"]*"[^>]*>([^<]{3,120})</g;
    const priceRe = /(?:قیمت|price)[^0-9]{0,20}([\d۰-۹,،]{4,20})/i;
    let m: RegExpExecArray | null;
    const seen = new Set<string>();
    while ((m = cardRe.exec(html)) !== null) {
      const id = m[1];
      if (seen.has(id)) continue;
      seen.add(id);
      const title = m[2].trim();
      // Look at a window after the card for a price token.
      const window = html.slice(m.index, m.index + 600);
      const pm = priceRe.exec(window);
      const priceIRR = pm ? parseIranianPriceToRial(pm[1]) : null;
      out.push({
        providerId: this.id,
        tier: this.tier,
        externalId: id,
        title,
        priceIRR,
        priceKind: "new",
        url: `https://emalls.ir/Product/${id}`,
        hasImage: true,
        sellerType: "business",
        fetchedAt: now,
      });
      if (out.length >= 40) break;
    }
    return out;
  }
}
