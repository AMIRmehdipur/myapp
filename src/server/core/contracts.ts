/**
 * Abstractions (ports) that decouple the Core Engine from concrete implementations.
 *
 * The engines and services depend ONLY on these interfaces — never on a specific
 * website, SDK, or storage engine. Adding a new price source is implementing
 * `IProvider` in one new file and registering it; no existing code changes.
 */

import type {
  RawListing,
  NormalizedListing,
  PhoneModel,
  PhoneVariant,
  ProviderTier,
  SpecOptionsMap,
  PriceResult,
  ConditionRule,
  InspectionState,
  InspectionResult,
  InventoryItem,
  Customer,
  CustomerTransaction,
  SyncState,
} from "./domain";

// ---------------------------------------------------------------------------
// Providers
// ---------------------------------------------------------------------------

export interface ProviderSearchQuery {
  modelText: string;
  variant?: PhoneVariant;
  city?: string;
  /** Incremental cursor from a previous run; provider returns only newer items. */
  cursor?: string;
  maxItems?: number;
}

export interface ProviderSearchResult {
  listings: RawListing[];
  nextCursor?: string;
  /** External ids the provider reports as still-active (for delist detection). */
  activeExternalIds?: string[];
}

export interface ProviderCapabilities {
  /** Can supply used-market pricing listings. */
  pricing: boolean;
  /** Can supply new-price references (for depreciation math). */
  newPricing: boolean;
  /** Can supply specs/variants/regions only. */
  specs: boolean;
}

/**
 * A single, independent market-data source. Divar, Sheypoor, Torob, Emalls,
 * Telegram channels, Gemini-grounding and any future source all implement this.
 */
export interface IProvider {
  readonly id: string; // stable, e.g. "divar"
  readonly label: string; // display name
  readonly tier: ProviderTier;
  readonly capabilities: ProviderCapabilities;

  /** Cheap liveness/reachability probe. Must never throw. */
  isAvailable(): Promise<boolean>;

  /** Fetch listings for a model/variant. Must respect the cursor for incremental sync. */
  search(query: ProviderSearchQuery): Promise<ProviderSearchResult>;

  /** Optional: fetch spec/variant options (tier3 / grounding sources). */
  fetchSpecOptions?(modelText: string, lang: "en" | "fa"): Promise<SpecOptionsMap>;
}

// ---------------------------------------------------------------------------
// Engines
// ---------------------------------------------------------------------------

export interface INormalizer {
  normalize(raw: RawListing, models: PhoneModel[]): NormalizedListing;
}

export interface IPriceEngine {
  compute(
    listings: NormalizedListing[],
    opts: {
      modelText: string;
      modelId?: string;
      variant?: PhoneVariant;
      history?: { day: string; medianIRR: number }[];
      newPriceIRR?: number;
    }
  ): PriceResult;
}

export interface IConditionEngine {
  evaluate(basePriceIRR: number, state: InspectionState, rules: ConditionRule[]): InspectionResult;
}

// ---------------------------------------------------------------------------
// Repositories (persistence ports)
// ---------------------------------------------------------------------------

export interface IPhoneRepository {
  all(): PhoneModel[];
  findById(id: string): PhoneModel | undefined;
  search(query: string): PhoneModel[];
  upsert(model: PhoneModel): void;
  count(): number;
}

export interface IListingRepository {
  upsertMany(listings: NormalizedListing[]): { inserted: number; updated: number };
  findForModel(modelId: string, variant?: PhoneVariant, sinceMs?: number): NormalizedListing[];
  findByProvider(providerId: string, externalIds: string[]): NormalizedListing[];
  markDelisted(providerId: string, keepExternalIds: string[], olderThanMs: number): number;
  activeExternalIds(providerId: string): string[];
  purgeOlderThan(ms: number): number;
}

export interface IPriceSnapshotRepository {
  save(modelId: string, variantKey: string, result: PriceResult): void;
  latest(modelId: string, variantKey: string): PriceResult | undefined;
  history(modelId: string, variantKey: string, days: number): { day: string; medianIRR: number }[];
}

export interface IConditionRuleRepository {
  all(): ConditionRule[];
  get(key: string): ConditionRule | undefined;
  upsert(rule: ConditionRule): void;
  resetDefaults(): void;
}

export interface IInventoryRepository {
  all(): InventoryItem[];
  findById(id: string): InventoryItem | undefined;
  insert(item: InventoryItem): void;
  update(item: InventoryItem): void;
  remove(id: string): void;
}

export interface ICustomerRepository {
  all(): Customer[];
  findById(id: string): Customer | undefined;
  insert(customer: Customer): void;
  update(customer: Customer): void;
  remove(id: string): void;
  transactions(customerId: string): CustomerTransaction[];
  addTransaction(tx: CustomerTransaction): void;
}

export interface ISettingsRepository {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  getSecret(key: string): string | undefined;
  setSecret(key: string, value: string): void;
  delete(key: string): void;
}

export interface ISyncStateRepository {
  get(providerId: string, modelKey: string): SyncState | undefined;
  set(state: SyncState): void;
  allForModel(modelKey: string): SyncState[];
}

// ---------------------------------------------------------------------------
// Logging
// ---------------------------------------------------------------------------

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogFields {
  [key: string]: unknown;
}

export interface ILogger {
  debug(msg: string, fields?: LogFields): void;
  info(msg: string, fields?: LogFields): void;
  warn(msg: string, fields?: LogFields): void;
  error(msg: string, fields?: LogFields): void;
  child(scope: string, base?: LogFields): ILogger;
}
