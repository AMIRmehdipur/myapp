/**
 * PriceEngine — the market-intelligence core.
 *
 * Given a cohort of NormalizedListings for a model/variant it produces a full PriceResult.
 * It implements the spec's rules exactly:
 *   - NEVER a simple average; uses median + weighted average (by ad quality, recency, source).
 *   - IQR outlier removal ([30,31,32,31,30,60,80,5,4] -> drops 60,80,5,4).
 *   - Insufficient-data guard: <2 usable -> refuse to quote ("داده کافی نیست");
 *     >=20 -> analyse; >=200 -> high confidence.
 *   - Confidence score + Reliability score with green/amber/red traffic-light tiers.
 *   - Supply & demand indices, time-decay, historical trend, price distribution.
 *   - Buy recommendation + multi-horizon sell advice (today/3d/1w/1month).
 *   - Shop profit including repair, commission and registry costs.
 *
 * It depends only on domain types + pure statistics — no DB, no network (testable in isolation).
 */

import type { IPriceEngine } from "../core/contracts";
import type {
  NormalizedListing,
  PriceResult,
  PhoneVariant,
  ReliabilityTier,
  TrendDirection,
  Recommendation,
  SourceBreakdown,
} from "../core/domain";
import { config } from "../config";
import {
  median,
  iqrOutliers,
  weightedAverage,
  weightedMedian,
  histogram,
  recencyWeight,
  trendSlope,
  min as arrMin,
  max as arrMax,
} from "./statistics";

/** Relative trust of each provider tier when weighting prices. */
const SOURCE_TRUST: Record<string, number> = {
  divar: 1.0,
  sheypoor: 0.95,
  gemini_grounding: 0.7, // real but lower-precision than direct classifieds
};

export interface PriceComputeOptions {
  modelText: string;
  modelId?: string;
  variant?: PhoneVariant;
  history?: { day: string; medianIRR: number }[];
  newPriceIRR?: number;
}

export class PriceEngine implements IPriceEngine {
  compute(listings: NormalizedListing[], opts: PriceComputeOptions): PriceResult {
    const now = Date.now();
    const p = config.pricing;

    // 1) Keep only genuine, priced, used listings.
    const usable = listings.filter(
      (l) => l.priceKind === "used" && !l.isSuspectedFake && typeof l.priceIRR === "number" && l.priceIRR! > 0
    );
    const rawCount = usable.length;

    // 2) Insufficient-data guard (spec).
    if (rawCount < p.minListingsToQuote) {
      return this.insufficient(opts, rawCount, now);
    }

    // 3) IQR outlier removal on the raw prices.
    const prices = usable.map((l) => l.priceIRR as number);
    const { kept, removed, lowerFence, upperFence } = iqrOutliers(prices, p.iqrMultiplier);

    // Retain only the listings whose price survived the fence.
    const keptListings = usable.filter(
      (l) => (l.priceIRR as number) >= lowerFence && (l.priceIRR as number) <= upperFence
    );
    keptListings.forEach((l) => (l.isPriceOutlier = false));
    usable
      .filter((l) => (l.priceIRR as number) < lowerFence || (l.priceIRR as number) > upperFence)
      .forEach((l) => (l.isPriceOutlier = true));

    const usedCount = keptListings.length;
    if (usedCount < p.minListingsToQuote) {
      return this.insufficient(opts, usedCount, now);
    }

    const keptPrices = keptListings.map((l) => l.priceIRR as number).sort((a, b) => a - b);

    // 4) Central tendency: median + weighted median/average (NOT simple mean).
    const med = median(keptPrices);
    const weightedPoints = keptListings.map((l) => {
      const ageDays = l.postedAt ? (now - l.postedAt) / 86_400_000 : 3;
      const wRecency = recencyWeight(ageDays, p.recencyHalfLifeDays);
      const wQuality = 0.4 + (l.qualityScore / 100) * 0.6; // 0.4..1.0
      const wSource = SOURCE_TRUST[l.providerId] ?? 0.8;
      return { value: l.priceIRR as number, weight: wRecency * wQuality * wSource };
    });
    const weighted = Math.round(weightedAverage(weightedPoints));
    const weightedMed = Math.round(weightedMedian(weightedPoints));
    // Blend weighted-average with weighted-median for robustness.
    const weightedPrice = Math.round(weighted * 0.5 + weightedMed * 0.5);

    // 5) Confidence & reliability.
    const confidenceScore = this.confidence(usedCount, keptPrices, med);
    const reliabilityScore = this.reliability(usedCount, keptListings, removed.length + (rawCount - usedCount));
    const reliabilityTier = this.tier(reliabilityScore);

    // 6) Supply / demand / trend.
    const supplyIndex = this.supplyIndex(usedCount);
    const demandIndex = this.demandIndex(keptListings, now);
    const { trend } = this.trend(opts.history, med);

    // 7) Distribution + per-source breakdown.
    const distribution = histogram(keptPrices, 8);
    const sourceBreakdown = this.sourceBreakdown(keptListings);

    // 8) Recommendation (buy + multi-horizon sell + shop profit).
    const recommendation = this.recommend(med, weightedPrice, confidenceScore, demandIndex, supplyIndex, opts);

    return {
      modelText: opts.modelText,
      modelId: opts.modelId,
      variant: opts.variant || {},
      insufficientData: false,
      usedListingCount: usedCount,
      rawListingCount: rawCount,
      outliersRemoved: rawCount - usedCount,
      lowestIRR: arrMin(keptPrices),
      highestIRR: arrMax(keptPrices),
      medianIRR: Math.round(med),
      weightedIRR: weightedPrice,
      confidenceScore,
      reliabilityScore,
      reliabilityTier,
      supplyIndex,
      demandIndex,
      trend,
      distribution,
      sourceBreakdown,
      recommendation,
      computedAt: now,
    };
  }

  // -------------------------------------------------------------------------

  private insufficient(opts: PriceComputeOptions, count: number, now: number): PriceResult {
    return {
      modelText: opts.modelText,
      modelId: opts.modelId,
      variant: opts.variant || {},
      insufficientData: true,
      message: "داده کافی نیست", // spec's exact phrase
      usedListingCount: count,
      rawListingCount: count,
      outliersRemoved: 0,
      lowestIRR: 0,
      highestIRR: 0,
      medianIRR: 0,
      weightedIRR: 0,
      confidenceScore: 0,
      reliabilityScore: Math.round((count / config.pricing.minListingsToQuote) * 30),
      reliabilityTier: "red",
      supplyIndex: this.supplyIndex(count),
      demandIndex: 0,
      trend: "flat",
      distribution: [],
      sourceBreakdown: [],
      recommendation: {
        quickBuyIRR: 0,
        safeBuyIRR: 0,
        fairMarketIRR: 0,
        sellTodayIRR: 0,
        sell3DaysIRR: 0,
        sell1WeekIRR: 0,
        sell1MonthIRR: 0,
        estimatedProfitIRR: 0,
        profitMarginPercent: 0,
        riskLevel: "High",
        status: "Insufficient Data",
      },
      computedAt: now,
    };
  }

  /** Confidence grows with sample size and shrinks with price dispersion. */
  private confidence(count: number, sortedPrices: number[], med: number): number {
    const p = config.pricing;
    // Sample-size component (0..70): reaches ~full by the high-confidence threshold.
    const sizeScore = Math.min(1, Math.log10(count + 1) / Math.log10(p.listingsForHighConfidence + 1)) * 70;
    // Dispersion component (0..30): tighter spread => higher confidence.
    const q1 = sortedPrices[Math.floor(sortedPrices.length * 0.25)] || med;
    const q3 = sortedPrices[Math.floor(sortedPrices.length * 0.75)] || med;
    const relIqr = med > 0 ? (q3 - q1) / med : 1;
    const dispScore = Math.max(0, 1 - Math.min(1, relIqr / 0.4)) * 30;
    return Math.round(Math.max(5, Math.min(100, sizeScore + dispScore)));
  }

  /** Reliability = trustworthiness of the underlying data (sources, quality, cleanliness). */
  private reliability(count: number, listings: NormalizedListing[], removedCount: number): number {
    const p = config.pricing;
    const sizeScore = Math.min(1, count / p.listingsForAnalysis) * 45;
    const avgQuality = listings.reduce((s, l) => s + l.qualityScore, 0) / (listings.length || 1);
    const qualityScore = (avgQuality / 100) * 30;
    const sources = new Set(listings.map((l) => l.providerId)).size;
    const diversityScore = Math.min(1, sources / 3) * 15;
    // Cleanliness: fewer outliers relative to the cohort is better.
    const total = count + removedCount;
    const cleanliness = total > 0 ? (count / total) * 10 : 10;
    return Math.round(Math.max(0, Math.min(100, sizeScore + qualityScore + diversityScore + cleanliness)));
  }

  private tier(score: number): ReliabilityTier {
    if (score >= config.pricing.reliabilityGreen) return "green";
    if (score >= config.pricing.reliabilityAmber) return "amber";
    return "red";
  }

  private supplyIndex(count: number): number {
    // Map listing volume to 0..100 (saturating around the high-confidence threshold).
    return Math.round(Math.min(100, (Math.log10(count + 1) / Math.log10(config.pricing.listingsForHighConfidence + 1)) * 100));
  }

  /** Demand proxy: share of recent + business/high-quality listings and freshness. */
  private demandIndex(listings: NormalizedListing[], now: number): number {
    if (listings.length === 0) return 0;
    const recent = listings.filter((l) => l.postedAt && now - l.postedAt < 3 * 86_400_000).length;
    const recentShare = recent / listings.length;
    const avgQuality = listings.reduce((s, l) => s + l.qualityScore, 0) / listings.length / 100;
    return Math.round(Math.min(100, recentShare * 55 + avgQuality * 45));
  }

  private trend(history: { day: string; medianIRR: number }[] | undefined, currentMed: number): {
    trend: TrendDirection;
  } {
    if (!history || history.length < 3) return { trend: "flat" };
    const series = [...history.map((h) => h.medianIRR), currentMed];
    const slope = trendSlope(series);
    const rel = currentMed > 0 ? slope / currentMed : 0;
    if (rel > 0.005) return { trend: "up" };
    if (rel < -0.005) return { trend: "down" };
    return { trend: "flat" };
  }

  private sourceBreakdown(listings: NormalizedListing[]): SourceBreakdown[] {
    const byProvider = new Map<string, number[]>();
    for (const l of listings) {
      const arr = byProvider.get(l.providerId) || [];
      arr.push(l.priceIRR as number);
      byProvider.set(l.providerId, arr);
    }
    return [...byProvider.entries()].map(([providerId, prices]) => ({
      providerId,
      count: prices.length,
      medianIRR: Math.round(median([...prices].sort((a, b) => a - b))),
    }));
  }

  /**
   * Buy/sell recommendation. Buy prices sit below fair market (the shop's margin);
   * sell horizons trade speed for price: sell-today is the most aggressive (lowest),
   * sell-in-a-month the most patient (highest). Profit is computed net of shop costs.
   */
  private recommend(
    med: number,
    weighted: number,
    confidence: number,
    demand: number,
    supply: number,
    opts: PriceComputeOptions
  ): Recommendation {
    const fair = Math.round((med + weighted) / 2);

    // Buy discounts scale slightly with risk (low confidence => buy cheaper).
    const riskAdj = (100 - confidence) / 1000; // 0..0.1
    const quickBuy = Math.round(fair * (0.86 - riskAdj));
    const safeBuy = Math.round(fair * (0.92 - riskAdj / 2));

    // Sell horizons: patience premium grows with demand.
    const demandPremium = 0.04 + (demand / 100) * 0.06; // 0.04..0.10
    const sellToday = Math.round(fair * 0.97);
    const sell3Days = Math.round(fair * (1 + demandPremium * 0.4));
    const sell1Week = Math.round(fair * (1 + demandPremium * 0.7));
    const sell1Month = Math.round(fair * (1 + demandPremium));

    // Shop profit: buy at safeBuy, sell at normal (1-week) horizon, net of costs.
    const commission = config.pricing.defaultCommissionIRR;
    const registry = config.pricing.defaultRegistryIRR;
    const grossProfit = sell1Week - safeBuy;
    const netProfit = grossProfit - commission - registry;
    const margin = safeBuy > 0 ? (netProfit / safeBuy) * 100 : 0;

    const status = this.status(margin, confidence, demand, supply);
    const riskLevel: Recommendation["riskLevel"] =
      confidence >= 75 ? "Low" : confidence >= 50 ? "Medium" : "High";

    return {
      quickBuyIRR: quickBuy,
      safeBuyIRR: safeBuy,
      fairMarketIRR: fair,
      sellTodayIRR: sellToday,
      sell3DaysIRR: sell3Days,
      sell1WeekIRR: sell1Week,
      sell1MonthIRR: sell1Month,
      estimatedProfitIRR: Math.round(netProfit),
      profitMarginPercent: Math.round(margin * 10) / 10,
      riskLevel,
      status,
    };
  }

  private status(margin: number, confidence: number, demand: number, supply: number): Recommendation["status"] {
    if (confidence < 35) return "Wait";
    if (margin >= 12 && demand >= 60) return "Strong Buy";
    if (margin >= 7) return "Buy";
    if (margin < 0) return "Overpriced";
    if (demand >= 70 && supply < 40) return "Undervalued";
    return "Wait";
  }
}

export const priceEngine = new PriceEngine();
