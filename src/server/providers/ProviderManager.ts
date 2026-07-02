/**
 * ProviderManager — the registry & orchestrator for all market-data providers.
 *
 * The Core Engine talks ONLY to this manager, never to a specific website. Providers are
 * registered here; adding a new source means writing one IProvider file and adding a line
 * to `createDefaultProviderManager()` — no other code changes (Open/Closed principle).
 *
 * Responsibilities:
 *  - keep providers organised by tier,
 *  - probe availability (skips unreachable providers gracefully),
 *  - fan out a search across the relevant tier and merge raw listings,
 *  - never let one provider's failure break the others.
 */

import type { IProvider, ProviderSearchQuery } from "../core/contracts";
import type { RawListing, ProviderTier } from "../core/domain";
import { createLogger } from "../infra/logger";
import { DivarProvider } from "./DivarProvider";
import { SheypoorProvider } from "./SheypoorProvider";
import { TorobProvider } from "./TorobProvider";
import { EmallsProvider } from "./EmallsProvider";
import { GeminiGroundingProvider } from "./GeminiGroundingProvider";

const log = createLogger("provider-manager");

export interface FanoutResult {
  listings: RawListing[];
  perProvider: { providerId: string; count: number; error?: string; skipped?: boolean }[];
  cursors: Record<string, string | undefined>;
  activeByProvider: Record<string, string[]>;
}

export class ProviderManager {
  private providers = new Map<string, IProvider>();

  register(provider: IProvider): this {
    if (this.providers.has(provider.id)) {
      log.warn("Provider already registered; overwriting", { id: provider.id });
    }
    this.providers.set(provider.id, provider);
    log.info("Registered provider", { id: provider.id, tier: provider.tier });
    return this;
  }

  get(id: string): IProvider | undefined {
    return this.providers.get(id);
  }

  all(): IProvider[] {
    return [...this.providers.values()];
  }

  byTier(tier: ProviderTier): IProvider[] {
    return this.all().filter((p) => p.tier === tier);
  }

  /** Inject the effective Gemini key into any provider that can use it (grounding). */
  configureApiKey(key?: string): void {
    for (const p of this.providers.values()) {
      const anyP = p as any;
      if (typeof anyP.setApiKey === "function") anyP.setApiKey(key);
    }
  }

  /**
   * Fan out a search across all providers of a tier. Providers run concurrently; a failure
   * or unavailability of one never aborts the others.
   */
  async fanout(tier: ProviderTier, query: ProviderSearchQuery): Promise<FanoutResult> {
    const providers = this.byTier(tier);
    const result: FanoutResult = {
      listings: [],
      perProvider: [],
      cursors: {},
      activeByProvider: {},
    };

    await Promise.all(
      providers.map(async (p) => {
        try {
          const available = await p.isAvailable();
          if (!available) {
            result.perProvider.push({ providerId: p.id, count: 0, skipped: true });
            log.info("Provider unavailable; skipping", { id: p.id });
            return;
          }
          const res = await p.search(query);
          result.listings.push(...res.listings);
          result.cursors[p.id] = res.nextCursor;
          result.activeByProvider[p.id] = res.activeExternalIds || res.listings.map((l) => l.externalId);
          result.perProvider.push({ providerId: p.id, count: res.listings.length });
        } catch (err: any) {
          result.perProvider.push({ providerId: p.id, count: 0, error: err?.message || String(err) });
          log.error("Provider search threw", { id: p.id, err: err?.message });
        }
      })
    );

    log.info("Fanout complete", {
      tier,
      model: query.modelText,
      total: result.listings.length,
      providers: result.perProvider,
    });
    return result;
  }

  /** Cheapest tier-2 new price found across new-price providers (for depreciation math). */
  async fetchNewPrice(query: ProviderSearchQuery): Promise<number | undefined> {
    const res = await this.fanout("tier2_new", query);
    const prices = res.listings.map((l) => l.priceIRR).filter((p): p is number => typeof p === "number" && p > 0);
    if (prices.length === 0) return undefined;
    prices.sort((a, b) => a - b);
    // Use the median of new prices to avoid a single outlier retailer skewing depreciation.
    const mid = Math.floor(prices.length / 2);
    return prices.length % 2 ? prices[mid] : Math.round((prices[mid - 1] + prices[mid]) / 2);
  }
}

/**
 * Build the default manager with all shipped providers registered.
 * ← THIS is the single place a new provider is added.
 */
export function createDefaultProviderManager(): ProviderManager {
  return new ProviderManager()
    .register(new DivarProvider())
    .register(new SheypoorProvider())
    .register(new GeminiGroundingProvider()) // resilient Tier-1
    .register(new TorobProvider()) // Tier-2 new prices
    .register(new EmallsProvider()); // Tier-2 new prices
}
