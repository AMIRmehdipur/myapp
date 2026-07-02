/**
 * SheypoorProvider — Tier 1 Iranian used-market pricing source (sheypoor.com).
 *
 * Independent provider using Sheypoor's public search JSON endpoint. Contained entirely
 * in this file; the Core Engine is agnostic to it.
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

const log = createLogger("provider:sheypoor");
const SEARCH_URL = "https://www.sheypoor.com/api/v10.0.0/listings";

export class SheypoorProvider implements IProvider {
  readonly id = "sheypoor";
  readonly label = "Sheypoor (شیپور)";
  readonly tier: ProviderTier = "tier1_price";
  readonly capabilities: ProviderCapabilities = { pricing: true, newPricing: false, specs: false };

  async isAvailable(): Promise<boolean> {
    const res = await httpRequest(
      { url: "https://www.sheypoor.com/api/v10.0.0/cities", timeoutMs: 6000, maxRetries: 1 },
      log
    );
    return res.ok;
  }

  async search(query: ProviderSearchQuery): Promise<ProviderSearchResult> {
    const page = query.cursor ? Number(query.cursor) || 1 : 1;
    const url =
      `${SEARCH_URL}?q=${encodeURIComponent(query.modelText)}` +
      `&categorySlug=mobile-phones&page=${page}&perPage=40&sort=newest`;

    const res = await httpRequest<any>({ url, timeoutMs: 12000 }, log);
    if (!res.ok || !res.data) {
      log.warn("Sheypoor search failed", { model: query.modelText, status: res.status });
      return { listings: [], activeExternalIds: [] };
    }

    const items: any[] = res.data.listings || res.data.data?.listings || res.data.items || [];
    const now = Date.now();
    const listings: RawListing[] = items
      .filter((it) => it && (it.id || it.token))
      .map((it) => {
        const id = String(it.id || it.token);
        const priceIRR = parseIranianPriceToRial(it.priceString || it.price || it.attributes?.price);
        return {
          providerId: this.id,
          tier: this.tier,
          externalId: id,
          title: it.title || it.name || "",
          description: it.description || "",
          priceIRR,
          priceKind: "used",
          city: it.locationName || it.city || undefined,
          url: it.url ? `https://www.sheypoor.com${it.url}` : `https://www.sheypoor.com/v/${id}`,
          imageUrls: it.image ? [it.image] : it.thumbImageURL ? [it.thumbImageURL] : [],
          hasImage: !!(it.image || it.thumbImageURL || it.imageCount),
          hasImei: false,
          hasInvoice: false,
          sellerType: it.isShop ? "business" : "private",
          postedAt: it.publishedAt ? Date.parse(it.publishedAt) || undefined : undefined,
          fetchedAt: now,
          raw: it,
        } as RawListing;
      });

    const hasMore = items.length >= 40;
    log.info("Sheypoor search complete", { model: query.modelText, count: listings.length, page });
    return {
      listings,
      nextCursor: hasMore ? String(page + 1) : undefined,
      activeExternalIds: listings.map((l) => l.externalId),
    };
  }
}
