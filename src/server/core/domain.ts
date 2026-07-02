/**
 * Domain model for MMIS.
 *
 * Pure data shapes and value objects with NO runtime dependencies. Every other layer
 * (providers, engines, repositories, API) speaks this vocabulary. This is the stable
 * contract that keeps the Core Engine independent of any specific website or storage.
 */

// ---------------------------------------------------------------------------
// Brands, provider tiers & sources
// ---------------------------------------------------------------------------

export type Brand = "apple" | "samsung" | "xiaomi" | "other";

/**
 * Provider tiers per the product specification:
 *  - tier1_price:  Iranian second-hand pricing (Divar, Sheypoor, Telegram, shops)
 *  - tier2_new:    New-price references used only to derive depreciation (Torob, Emalls)
 *  - tier3_spec:   Global sources used ONLY for specs/variants/regions — never pricing
 */
export type ProviderTier = "tier1_price" | "tier2_new" | "tier3_spec";

/** Kind of value a listing price represents. */
export type PriceKind = "used" | "new";

// ---------------------------------------------------------------------------
// Variants & specification
// ---------------------------------------------------------------------------

/** A concrete purchasable configuration of a phone model. */
export interface PhoneVariant {
  storage?: string; // e.g. "256GB"
  ram?: string; // e.g. "8GB"
  color?: string;
  networkVersion?: string; // e.g. "5G"
  dualSim?: boolean;
  /** Region/part-number designation, e.g. Apple "ZP/A", Samsung "SM-S918B", Xiaomi "Global". */
  region?: string;
  carrier?: string;
}

/** A canonical phone model in the reference catalog. */
export interface PhoneModel {
  id: string; // stable slug, e.g. "apple-iphone-15-pro-max"
  brand: Brand;
  brandLabel: string; // display, e.g. "Apple"
  model: string; // display, e.g. "iPhone 15 Pro Max"
  aliases: string[]; // search synonyms
  launchDate?: string;
  createdAt: number;
  updatedAt: number;
}

/** A single spec option with its estimated market price impact. */
export interface SpecOption {
  value: string;
  priceImpactPercent: number; // relative to the base configuration
  notes?: string;
  isOfficial?: boolean;
}

export type SpecFieldKey =
  | "storage"
  | "ram"
  | "region"
  | "networkVersion"
  | "color"
  | "dualSim"
  | "trendDirection"
  | "averageSellingTime";

export type SpecOptionsMap = Partial<Record<SpecFieldKey, SpecOption[]>>;

// ---------------------------------------------------------------------------
// Listings (raw -> normalized)
// ---------------------------------------------------------------------------

/**
 * A listing exactly as returned by a provider, before any cleaning.
 * `raw` preserves the untouched provider payload for auditability.
 */
export interface RawListing {
  providerId: string; // e.g. "divar"
  tier: ProviderTier;
  externalId: string; // provider-native id (for dedup & incremental sync)
  title: string;
  description?: string;
  priceIRR?: number | null; // null when the ad hides the price / "توافقی"
  priceKind: PriceKind;
  city?: string;
  url?: string;
  imageUrls?: string[];
  hasImage?: boolean;
  hasImei?: boolean;
  hasInvoice?: boolean;
  sellerType?: "private" | "business" | "unknown";
  postedAt?: number; // epoch ms
  fetchedAt: number; // epoch ms
  raw?: unknown; // original payload (JSON-serialisable)
}

/**
 * A listing after normalization: model/variant/region resolved, quality scored,
 * and flagged if it looks fake or has an unrealistic price.
 */
export interface NormalizedListing {
  id: string; // deterministic hash -> enables cross-run dedup
  providerId: string;
  tier: ProviderTier;
  externalId: string;
  modelId?: string; // resolved reference model, if matched
  brand: Brand;
  modelText: string; // best-effort model string
  variant: PhoneVariant;
  priceIRR: number | null;
  priceKind: PriceKind;
  city?: string;
  url?: string;
  title: string;
  description?: string;
  /** 0..100 ad-quality score (photo=50, +IMEI=80, +desc=90, +invoice=98 ...). */
  qualityScore: number;
  isSuspectedFake: boolean;
  isPriceOutlier: boolean; // set later by the price engine relative to the cohort
  reasons: string[]; // human-readable notes on why flags were set
  postedAt?: number;
  fetchedAt: number;
  contentHash: string; // for detecting updates during incremental sync
}

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------

export type ReliabilityTier = "green" | "amber" | "red";
export type TrendDirection = "up" | "down" | "flat";

export interface SourceBreakdown {
  providerId: string;
  count: number;
  medianIRR: number;
}

/** Buy/sell guidance including multi-horizon selling advice and shop profit. */
export interface Recommendation {
  quickBuyIRR: number;
  safeBuyIRR: number;
  fairMarketIRR: number;
  // Selling horizons (spec: today / 3 days / 1 week / 1 month)
  sellTodayIRR: number;
  sell3DaysIRR: number;
  sell1WeekIRR: number;
  sell1MonthIRR: number;
  estimatedProfitIRR: number;
  profitMarginPercent: number;
  riskLevel: "Low" | "Medium" | "High";
  status: "Strong Buy" | "Buy" | "Wait" | "Overpriced" | "Undervalued" | "Insufficient Data";
}

/** The full market-intelligence result the price engine produces for a cohort. */
export interface PriceResult {
  modelText: string;
  modelId?: string;
  variant: PhoneVariant;

  /** True when there is not enough real data to responsibly quote a price. */
  insufficientData: boolean;
  message?: string; // e.g. "داده کافی نیست"

  usedListingCount: number; // listings actually used after outlier removal
  rawListingCount: number; // total considered before filtering
  outliersRemoved: number;

  lowestIRR: number;
  highestIRR: number;
  medianIRR: number;
  weightedIRR: number;

  confidenceScore: number; // 0..100
  reliabilityScore: number; // 0..100 (data trustworthiness)
  reliabilityTier: ReliabilityTier;

  supplyIndex: number; // 0..100
  demandIndex: number; // 0..100
  trend: TrendDirection;

  /** Discretised price distribution for the histogram (no fake curve). */
  distribution: { bucketIRR: number; count: number }[];
  sourceBreakdown: SourceBreakdown[];

  recommendation: Recommendation;

  computedAt: number;
}

// ---------------------------------------------------------------------------
// Condition engine
// ---------------------------------------------------------------------------

export type DeductionType = "fixed" | "percent";

/** A configurable deduction rule for a single inspection condition. */
export interface ConditionRule {
  key: string; // e.g. "lcdReplaced"
  labelEn: string;
  labelFa: string;
  category: "display" | "board" | "component" | "documentation" | "cosmetic";
  type: DeductionType;
  value: number; // IRR when type=fixed; percent (0..100) when type=percent
  /** Portion of the deduction that reflects a repairable defect (0..1). */
  repairShare: number;
  enabled: boolean;
  /** When true this condition is a boolean toggle; when false it is measured (e.g. battery health). */
  isToggle: boolean;
  updatedAt: number;
}

/** Input state of an inspection (condition key -> active/measured). */
export interface InspectionState {
  toggles: Record<string, boolean>;
  batteryHealth?: number; // percent
  measures?: Record<string, number>;
}

export interface InspectionResult {
  basePriceIRR: number;
  deductionsTotalIRR: number;
  repairCostIRR: number;
  finalBuyIRR: number;
  finalSellIRR: number;
  expectedProfitIRR: number;
  riskScore: number; // 0..100 (higher = riskier)
  confidenceScore: number; // 0..100
  breakdown: { key: string; label: string; amountIRR: number; type: DeductionType }[];
}

// ---------------------------------------------------------------------------
// AI vision
// ---------------------------------------------------------------------------

export interface AiVisionResult {
  scratchesDetected: boolean;
  frameDamageDetected: boolean;
  nonOriginalPartsDetected: boolean;
  backCoverReplaced: boolean;
  screenReplaced: boolean;
  cameraScratchesDetected: boolean;
  lensCracksDetected: boolean;
  waterDamageIndicated: boolean;
  bodyBendingDetected: boolean;
  missingScrewsDetected: boolean;
  colorMismatchDetected: boolean;
  cosmeticGrade: "A+" | "A" | "B" | "C" | "D" | "F";
  aiReport: string;
  confidence: number; // 0..100
  suggestedDeductionsIRR: number;
  repairCostIRR: number;
  riskAssessment: "Low" | "Medium" | "High";
  suggestedBuyIRR?: number;
}

// ---------------------------------------------------------------------------
// Inventory & customers
// ---------------------------------------------------------------------------

export type LotStatus = "Purchased" | "Repairing" | "Ready to Sell" | "Sold" | "Reserved";

export interface InventoryItem {
  id: string;
  brand: string;
  model: string;
  specs: string;
  imei: string;
  purchasePriceIRR: number;
  sellingPriceIRR?: number;
  repairCostIRR: number;
  accessories: string[];
  purchaseDate: string; // ISO date
  sellingDate?: string;
  status: LotStatus;
  warrantyStatus: string;
  profitIRR?: number;
  createdAt: number;
  updatedAt: number;
}

export type TxType = "purchase" | "sale" | "trade-in";

export interface CustomerTransaction {
  id: string;
  customerId: string;
  date: string;
  type: TxType;
  phone: string;
  amountIRR: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
  // Aggregates (derived, but persisted for fast reads)
  purchaseCount: number;
  salesCount: number;
  tradeInCount: number;
  totalVolumeIRR: number;
}

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

export interface SyncState {
  providerId: string;
  modelKey: string; // model/variant scope of the cursor
  cursor?: string; // provider pagination/incremental cursor
  lastSyncAt?: number;
  lastSuccessAt?: number;
  lastError?: string;
}

export interface SyncOutcome {
  providerId: string;
  fetched: number;
  inserted: number;
  updated: number;
  delisted: number;
  durationMs: number;
  error?: string;
}
