/**
 * TorobProvider — Tier 2 NEW-price reference source (torob.com).
 *
 * Torob aggregates new-product retail prices. Per the spec, tier-2 sources are used
 * ONLY to derive depreciation (new -> used), never as used-market pricing. The
 * `priceKind` is therefore always "new" and the price engine treats it accordingly.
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

const log = createLogger("provider:torob");
const SEARCH_URL = "https://api.torob.com/v4/base-product/search/";

export class TorobProvider implements IProvider {
  readonly id = "torob";
  readonly label = "Torob (ترب - قیمت نو)";
  readonly tier: ProviderTier = "tier2_new";
  readonly capabilities: ProviderCapabilities = { pricing: false, newPricing: true, specs: false };

  async isAvailable(): Promise<boolean> {
    const res = await httpRequest(
      { url: `${SEARCH_URL}?q=iphone&page=0`, timeoutMs: 6000, maxRetries: 1 },
      log
    );
    return res.ok;
  }

  async search(query: ProviderSearchQuery): Promise<ProviderSearchResult> {
    const page = query.cursor ? Number(query.cursor) || 0 : 0;
    const url = `${SEARCH_URL}?q=${encodeURIComponent(query.modelText)}&page=${page}&sort=popularity`;
    const res = await httpRequest<any>({ url, timeoutMs: 12000 }, log);
    if (!res.ok || !res.data) {
      log.warn("Torob search failed", { model: query.modelText, status: res.status });
      return { listings: [], activeExternalIds: [] };
    }

    const items: any[] = res.data.results || [];
    const now = Date.now();
    const listings: RawListing[] = items
      .filter((it) => it && (it.random_key || it.id))
      .map((it) => {
        const id = String(it.random_key || it.id);
        // Torob exposes price_text / price for the cheapest new listing.
        const priceIRR = parseIranianPriceToRial(it.price_text || it.price);
        return {
          providerId: this.id,
          tier: this.tier,
          externalId: id,
          title: it.name1 || it.name2 || it.name || "",
          description: it.name2 || "",
          priceIRR,
          priceKind: "new",
          url: it.web_client_absolute_url
            ? `https://torob.com${it.web_client_absolute_url}`
            : undefined,
          imageUrls: it.image_url ? [it.image_url] : [],
          hasImage: !!it.image_url,
          sellerType: "business",
          fetchedAt: now,
          raw: it,
        } as RawListing;
      });

    const hasMore = items.length >= 24;
    log.info("Torob search complete", { model: query.modelText, count: listings.length, page });
    return {
      listings,
      nextCursor: hasMore ? String(page + 1) : undefined,
      activeExternalIds: listings.map((l) => l.externalId),
    };
  }
}
