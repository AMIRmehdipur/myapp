/**
 * Composition root.
 *
 * Wires the whole backend together once, in one place (Dependency Injection), and exposes
 * a single `app` object the API layer consumes. Nothing else constructs repositories,
 * engines or services directly — this keeps layers decoupled and the graph explicit.
 */

import { getDb } from "./infra/db/database";
import { attachLogSink } from "./infra/logger";
import { dbLogSink } from "./infra/db/logSink";
import { seedIfEmpty } from "./infra/db/seed";
import { createLogger } from "./infra/logger";

import {
  PhoneRepository,
  ListingRepository,
  PriceSnapshotRepository,
  ConditionRuleRepository,
  InventoryRepository,
  CustomerRepository,
  SettingsRepository,
  SyncStateRepository,
} from "./infra/db/repositories";

import { createDefaultProviderManager, ProviderManager } from "./providers/ProviderManager";
import { MarketService } from "./services/marketService";
import { SyncEngine } from "./services/syncEngine";
import { conditionEngine } from "./engines/conditionEngine";
import { geminiService } from "./ai/geminiService";

const log = createLogger("bootstrap");

export interface AppContext {
  providers: ProviderManager;
  market: MarketService;
  sync: SyncEngine;
  repos: {
    phones: PhoneRepository;
    listings: ListingRepository;
    snapshots: PriceSnapshotRepository;
    conditionRules: ConditionRuleRepository;
    inventory: InventoryRepository;
    customers: CustomerRepository;
    settings: SettingsRepository;
    syncState: SyncStateRepository;
  };
  conditionEngine: typeof conditionEngine;
  gemini: typeof geminiService;
}

let ctx: AppContext | null = null;

export function bootstrap(): AppContext {
  if (ctx) return ctx;

  // 1) DB + logging sink + seed reference data.
  getDb();
  attachLogSink(dbLogSink);
  seedIfEmpty();

  // 2) Load any persisted Gemini key into the AI service default (server-side use).
  const settings = new SettingsRepository();
  const savedKey = settings.getSecret("gemini_api_key");
  if (savedKey) {
    // Make it available as the process-wide default without logging it.
    (geminiService as any).clients; // touch to ensure module init
    process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || savedKey;
    log.info("Loaded persisted Gemini key into AI service");
  }

  // 3) Providers, services, sync.
  const providers = createDefaultProviderManager();
  const market = new MarketService(providers);
  const sync = new SyncEngine(providers);

  ctx = {
    providers,
    market,
    sync,
    repos: {
      phones: new PhoneRepository(),
      listings: new ListingRepository(),
      snapshots: new PriceSnapshotRepository(),
      conditionRules: new ConditionRuleRepository(),
      inventory: new InventoryRepository(),
      customers: new CustomerRepository(),
      settings,
      syncState: new SyncStateRepository(),
    },
    conditionEngine,
    gemini: geminiService,
  };

  log.info("Backend bootstrapped");
  return ctx;
}
