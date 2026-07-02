/**
 * DivarProvider — Tier 1 Iranian used-market pricing source (divar.ir).
 *
 * Uses Divar's public web-search JSON API. This is an INDEPENDENT provider: the Core
 * Engine knows nothing about Divar's URLs or payload shape — all of that is contained
 * here. Adding/removing Divar changes nothing elsewhere.
 *
 * Divar's API is paginated with a `last-post-date` cursor which we reuse as the
 * incremental-sync cursor so re-syncs only pull newer posts.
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

const log = createLogger("provider:divar");
const SEARCH_URL = "https://api.divar.ir/v8/postlist/w/search";

export class DivarProvider implements IProvider {
  readonly id = "divar";
  readonly label = "Divar (دیوار)";
  readonly tier: ProviderTier = "tier1_price";
  readonly capabilities: ProviderCapabilities = { pricing: true, newPricing: false, specs: false };

  async isAvailable(): Promise<boolean> {
    const res = await httpRequest(
      { url: "https://api.divar.ir/v8/places/cities", timeoutMs: 6000, maxRetries: 1 },
      log
    );
    return res.ok;
  }

  async search(query: ProviderSearchQuery): Promise<ProviderSearchResult> {
    const pageBody: Record<string, unknown> = {
      city_ids: ["1"], // Tehran; expandable per shop location
      search_data: {
        form_data: {
          data: {
            category: { str: { value: "mobile-phones" } },
          },
        },
        query: query.modelText,
      },
      pagination_data: query.cursor
        ? { "@type": "type.googleapis.com/post_list.PaginationData", last_post_date: query.cursor }
        : undefined,
    };

    const res = await httpRequest<any>(
      { url: SEARCH_URL, method: "POST", body: pageBody, timeoutMs: 12000 },
      log
    );

    if (!res.ok || !res.data) {
      log.warn("Divar search failed", { model: query.modelText, status: res.status });
      return { listings: [], activeExternalIds: [] };
    }

    const widgets: any[] = res.data.list_widgets || res.data.web_widgets?.post_list || [];
    const listings: RawListing[] = [];
    const now = Date.now();

    for (const w of widgets) {
      const d = w?.data;
      if (!d || !d.token) continue;
      const priceText: string = d.middle_description_text || d.action?.payload?.web_info?.price || "";
      const priceIRR = parseIranianPriceToRial(priceText);
      listings.push({
        providerId: this.id,
        tier: this.tier,
        externalId: String(d.token),
        title: d.title || "",
        description: d.top_description_text || d.bottom_description_text || "",
        priceIRR,
        priceKind: "used",
        city: d.city || "تهران",
        url: d.token ? `https://divar.ir/v/${d.token}` : undefined,
        imageUrls: d.image_url ? [d.image_url] : [],
        hasImage: !!d.image_url || !!d.image_count,
        hasImei: false,
        hasInvoice: false,
        sellerType: "unknown",
        postedAt: d.sort_date ? Number(d.sort_date) : undefined,
        fetchedAt: now,
        raw: d,
      });
    }

    const nextCursor: string | undefined =
      res.data.pagination?.data?.last_post_date ||
      res.data.pagination_data?.last_post_date ||
      undefined;

    log.info("Divar search complete", { model: query.modelText, count: listings.length });
    return {
      listings,
      nextCursor,
      activeExternalIds: listings.map((l) => l.externalId),
    };
  }
}
