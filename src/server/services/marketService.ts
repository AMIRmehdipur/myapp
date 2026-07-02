/**
 * MarketService — orchestrates the full pipeline for a model query:
 *
 *   ProviderManager.fanout  →  Normalizer  →  ListingRepository (persist/dedup)
 *        →  PriceEngine (median/weighted/outlier/…)  →  PriceSnapshotRepository (history)
 *
 * This is the single entry point the API calls to get a real, DB-backed market result.
 * It is offline-first: if providers return nothing new (blocked/offline), it computes from
 * the listings already cached in SQLite, so the terminal keeps working without internet.
 */

import type { PriceResult, PhoneVariant, NormalizedListing } from "../core/domain";
import { createLogger } from "../infra/logger";
import { ProviderManager } from "../providers/ProviderManager";
import { normalizer } from "../engines/normalizer";
import { priceEngine } from "../engines/priceEngine";
import {
  PhoneRepository,
  ListingRepository,
  PriceSnapshotRepository,
  variantKey,
} from "../infra/db/repositories";

const log = createLogger("service:market");

export interface MarketQuery {
  modelText: string;
  variant?: PhoneVariant;
  apiKey?: string;
  /** When true, force a live provider fetch; otherwise use cache if it is fresh. */
  forceRefresh?: boolean;
  /** Consider cached listings fresh if fetched within this window (ms). */
  freshWindowMs?: number;
}

export class MarketService {
  constructor(
    private readonly providers: ProviderManager,
    private readonly phones = new PhoneRepository(),
    private readonly listings = new ListingRepository(),
    private readonly snapshots = new PriceSnapshotRepository()
  ) {}

  async analyze(query: MarketQuery): Promise<PriceResult> {
    const models = this.phones.all();
    this.providers.configureApiKey(query.apiKey);

    // 1) Decide whether to hit providers or serve from cache.
    const freshWindow = query.freshWindowMs ?? 30 * 60 * 1000; // 30 min
    const modelMatch = this.matchModelId(query.modelText, models);
    const cached = this.loadCached(modelMatch, query.modelText, query.variant);
    const cacheIsFresh =
      cached.length > 0 && cached.some((l) => Date.now() - l.fetchedAt < freshWindow);

    let listings = cached;
    if (query.forceRefresh || !cacheIsFresh) {
      const fetched = await this.refreshFromProviders(query, models, modelMatch);
      // Merge fresh + cached (fresh already persisted); reload to get the unified set.
      listings = this.loadCached(modelMatch, query.modelText, query.variant);
      if (listings.length === 0) listings = fetched; // brand-new model, nothing persisted yet
    } else {
      log.info("Serving market analysis from cache", { model: query.modelText, count: cached.length });
    }

    // 2) New-price reference for depreciation context (tier-2), best-effort.
    let newPriceIRR: number | undefined;
    try {
      if (query.forceRefresh || !cacheIsFresh) {
        newPriceIRR = await this.providers.fetchNewPrice({ modelText: query.modelText });
      }
    } catch (err: any) {
      log.warn("New-price fetch failed (non-fatal)", { err: err?.message });
    }

    // 3) Historical trend from snapshots.
    const vKey = variantKey(query.variant);
    const history = this.snapshots.history(modelMatch || query.modelText, vKey, 90);

    // 4) Compute the market result.
    const result = priceEngine.compute(listings, {
      modelText: query.modelText,
      modelId: modelMatch,
      variant: query.variant,
      history,
      newPriceIRR,
    });

    // 5) Persist a daily snapshot for trend building (skip when insufficient).
    if (!result.insufficientData) {
      try {
        this.snapshots.save(modelMatch || query.modelText, vKey, result);
      } catch (err: any) {
        log.warn("Failed to save price snapshot", { err: err?.message });
      }
    }

    return result;
  }

  /** Fetch from tier-1 providers, normalize, and persist. Returns the fresh normalized set. */
  private async refreshFromProviders(
    query: MarketQuery,
    models: ReturnType<PhoneRepository["all"]>,
    modelId?: string
  ): Promise<NormalizedListing[]> {
    const fan = await this.providers.fanout("tier1_price", {
      modelText: query.modelText,
      variant: query.variant,
    });

    const normalized = fan.listings.map((raw) => normalizer.normalize(raw, models));
    if (normalized.length > 0) {
      const { inserted, updated } = this.listings.upsertMany(normalized);
      log.info("Persisted provider listings", {
        model: query.modelText,
        fetched: normalized.length,
        inserted,
        updated,
      });
    } else {
      log.warn("Providers returned no listings", { model: query.modelText, perProvider: fan.perProvider });
    }
    void modelId;
    return normalized;
  }

  private matchModelId(modelText: string, models: ReturnType<PhoneRepository["all"]>): string | undefined {
    const t = modelText.toLowerCase();
    let best: { id: string; score: number } | undefined;
    for (const m of models) {
      const cands = [m.model.toLowerCase(), ...m.aliases.map((a) => a.toLowerCase())];
      for (const c of cands) {
        if (c && t.includes(c) && (!best || c.length > best.score)) best = { id: m.id, score: c.length };
      }
    }
    return best?.id;
  }

  private loadCached(
    modelId: string | undefined,
    modelText: string,
    variant?: PhoneVariant
  ): NormalizedListing[] {
    if (modelId) {
      const byModel = this.listings.findForModel(modelId, variant);
      if (byModel.length > 0) return byModel;
    }
    return this.listings.findForModelText(modelText);
  }
}
