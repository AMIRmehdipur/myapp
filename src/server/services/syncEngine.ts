/**
 * SyncEngine — incremental background synchronization.
 *
 * Per the spec: never re-download everything. For each tracked model it resumes each
 * provider from its saved cursor, fetches only newer pages, upserts (insert/update only
 * changed rows via content-hash), and marks listings that disappeared as delisted. All
 * data is cached in SQLite so the app browses fully offline between syncs.
 *
 * Runs on an interval as a background worker; also exposes `syncModel()` for on-demand use.
 */

import type { SyncOutcome } from "../core/domain";
import { config } from "../config";
import { createLogger } from "../infra/logger";
import { ProviderManager } from "../providers/ProviderManager";
import { normalizer } from "../engines/normalizer";
import {
  PhoneRepository,
  ListingRepository,
  SyncStateRepository,
} from "../infra/db/repositories";

const log = createLogger("sync");

export class SyncEngine {
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly providers: ProviderManager,
    private readonly phones = new PhoneRepository(),
    private readonly listings = new ListingRepository(),
    private readonly syncState = new SyncStateRepository()
  ) {}

  /** Start the periodic background worker. Idempotent. */
  start(): void {
    if (!config.sync.enabled) {
      log.info("Sync disabled by config");
      return;
    }
    if (this.timer) return;
    log.info("Starting background sync worker", { intervalMs: config.sync.intervalMs });
    // Kick off shortly after boot, then on the configured interval.
    this.timer = setInterval(() => void this.runOnce(), config.sync.intervalMs);
    setTimeout(() => void this.runOnce(), 5000);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** One sweep over all tracked models (those in the reference catalog). */
  async runOnce(apiKey?: string): Promise<SyncOutcome[]> {
    if (this.running) {
      log.debug("Sync already in progress; skipping tick");
      return [];
    }
    this.running = true;
    const outcomes: SyncOutcome[] = [];
    try {
      this.providers.configureApiKey(apiKey);
      const models = this.phones.all();
      for (const m of models) {
        const modelText = `${m.brandLabel} ${m.model}`;
        const perModel = await this.syncModel(modelText);
        outcomes.push(...perModel);
      }
      // Housekeeping: purge listings delisted long ago.
      const purged = this.listings.purgeOlderThan(Date.now() - 30 * 86_400_000);
      if (purged > 0) log.info("Purged old delisted listings", { purged });
    } catch (err: any) {
      log.error("Sync sweep failed", { err: err?.message });
    } finally {
      this.running = false;
    }
    return outcomes;
  }

  /** Incrementally sync a single model across all tier-1 providers. */
  async syncModel(modelText: string): Promise<SyncOutcome[]> {
    const models = this.phones.all();
    const providers = this.providers.byTier("tier1_price");
    const outcomes: SyncOutcome[] = [];

    for (const provider of providers) {
      const started = Date.now();
      const modelKey = modelText.toLowerCase();
      const state = this.syncState.get(provider.id, modelKey);
      const outcome: SyncOutcome = {
        providerId: provider.id,
        fetched: 0,
        inserted: 0,
        updated: 0,
        delisted: 0,
        durationMs: 0,
      };

      try {
        if (!(await provider.isAvailable())) {
          outcome.error = "unavailable";
          outcome.durationMs = Date.now() - started;
          outcomes.push(outcome);
          continue;
        }

        const res = await provider.search({ modelText, cursor: state?.cursor });
        outcome.fetched = res.listings.length;

        if (res.listings.length > 0) {
          const normalized = res.listings.map((r) => normalizer.normalize(r, models));
          const { inserted, updated } = this.listings.upsertMany(normalized);
          outcome.inserted = inserted;
          outcome.updated = updated;
        }

        // Delist detection: anything active for this provider not seen recently.
        const staleThreshold = Date.now() - config.sync.staleAfterMs;
        outcome.delisted = this.listings.markDelisted(
          provider.id,
          res.activeExternalIds || [],
          staleThreshold
        );

        this.syncState.set({
          providerId: provider.id,
          modelKey,
          cursor: res.nextCursor,
          lastSyncAt: Date.now(),
          lastSuccessAt: Date.now(),
          lastError: undefined,
        });
      } catch (err: any) {
        outcome.error = err?.message || String(err);
        this.syncState.set({
          providerId: provider.id,
          modelKey,
          cursor: state?.cursor,
          lastSyncAt: Date.now(),
          lastSuccessAt: state?.lastSuccessAt,
          lastError: outcome.error,
        });
        log.error("Model sync failed", { provider: provider.id, model: modelText, err: outcome.error });
      }

      outcome.durationMs = Date.now() - started;
      outcomes.push(outcome);
    }

    return outcomes;
  }
}
