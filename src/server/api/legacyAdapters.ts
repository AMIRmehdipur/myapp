/**
 * Adapters that map the new, richer domain results onto the response shapes the existing
 * UI already consumes — so the frontend keeps working unchanged during migration — while
 * ALSO attaching the new fields (reliability tier/score, insufficient-data flag, sell
 * horizons, distribution) that the wired-up UI will progressively adopt.
 *
 * There are no fabricated numbers here: every value is derived from the real PriceResult.
 */

import type { PriceResult, SpecOptionsMap } from "../core/domain";

/** Legacy market response consumed by Overview/Header. Extended with new-engine fields. */
export function toLegacyMarket(result: PriceResult, modelName: string, isFa: boolean): any {
  const rec = result.recommendation;
  const narrative = buildNarrative(result, modelName, isFa);

  return {
    // --- identity (variant is unknown at this level; UI fills specs via spec-options) ---
    brand: guessBrand(modelName),
    model: modelName,
    storage: result.variant?.storage || "",
    ram: result.variant?.ram || "",
    region: result.variant?.region || "",
    color: result.variant?.color || "",
    networkVersion: result.variant?.networkVersion || "",
    dualSim: !!result.variant?.dualSim,
    isGlobal: true,
    launchDate: "",
    popularityScore: result.demandIndex,
    demandScore: result.demandIndex,
    availabilityScore: result.supplyIndex,
    averageSellingTime: sellTimeFromDemand(result.demandIndex),
    trendDirection: result.trend,

    // --- legacy marketPrices block ---
    marketPrices: {
      lowestPrice: result.lowestIRR,
      highestPrice: result.highestIRR,
      medianPrice: result.medianIRR,
      weightedPrice: result.weightedIRR,
      confidenceScore: result.confidenceScore,
      listingsCount: result.usedListingCount,
    },

    // --- legacy recommendation block ---
    recommendation: {
      quickBuyPrice: rec.quickBuyIRR,
      safeBuyPrice: rec.safeBuyIRR,
      fairMarketPrice: rec.fairMarketIRR,
      quickSellPrice: rec.sellTodayIRR,
      normalSellPrice: rec.sell1WeekIRR,
      maxProfitSellPrice: rec.sell1MonthIRR,
      estimatedProfit: rec.estimatedProfitIRR,
      profitMargin: rec.profitMarginPercent,
      riskLevel: rec.riskLevel,
      status: rec.status,
    },

    aiNarrative: narrative,
    sources: result.sourceBreakdown.map((s) => ({
      title: `${s.providerId} (${s.count})`,
      uri: providerUri(s.providerId),
    })),

    // --- NEW engine fields (adopted progressively by the UI) ---
    insufficientData: result.insufficientData,
    message: result.message,
    reliabilityScore: result.reliabilityScore,
    reliabilityTier: result.reliabilityTier,
    supplyIndex: result.supplyIndex,
    demandIndex: result.demandIndex,
    outliersRemoved: result.outliersRemoved,
    rawListingCount: result.rawListingCount,
    distribution: result.distribution,
    sourceBreakdown: result.sourceBreakdown,
    sellHorizons: {
      today: rec.sellTodayIRR,
      threeDays: rec.sell3DaysIRR,
      oneWeek: rec.sell1WeekIRR,
      oneMonth: rec.sell1MonthIRR,
    },
  };
}

export function toLegacySpecOptions(specs: SpecOptionsMap, modelName: string, specType: string): any {
  const options = (specs as any)[specType] || [];
  return { specType, modelName, options };
}

function guessBrand(modelName: string): string {
  const t = modelName.toLowerCase();
  if (t.includes("iphone") || t.includes("apple")) return "Apple";
  if (t.includes("galaxy") || t.includes("samsung")) return "Samsung";
  if (t.includes("xiaomi") || t.includes("redmi") || t.includes("poco")) return "Xiaomi";
  return "Smartphone";
}

function sellTimeFromDemand(demand: number): number {
  // Higher demand => faster turnover (days). Purely derived from the demand index.
  if (demand >= 75) return 2;
  if (demand >= 55) return 3;
  if (demand >= 35) return 5;
  return 8;
}

function providerUri(providerId: string): string {
  switch (providerId) {
    case "divar":
      return "https://divar.ir";
    case "sheypoor":
      return "https://www.sheypoor.com";
    case "torob":
      return "https://torob.com";
    case "emalls":
      return "https://emalls.ir";
    default:
      return "";
  }
}

function buildNarrative(result: PriceResult, modelName: string, isFa: boolean): string {
  if (result.insufficientData) {
    return isFa
      ? `برای «${modelName}» داده کافی و معتبر در بازار یافت نشد (${result.usedListingCount} آگهی). قیمت قابل اتکا نیست؛ لطفاً بعداً دوباره تلاش کنید یا مدل دقیق‌تری جستجو کنید.`
      : `Insufficient reliable market data for "${modelName}" (${result.usedListingCount} listings). A dependable price cannot be quoted yet.`;
  }
  const tierFa = result.reliabilityTier === "green" ? "بالا" : result.reliabilityTier === "amber" ? "متوسط" : "پایین";
  const trendFa = result.trend === "up" ? "صعودی" : result.trend === "down" ? "نزولی" : "پایدار";
  const trendEn = result.trend;
  return isFa
    ? `تحلیل «${modelName}» بر پایه ${result.usedListingCount} آگهی معتبر (پس از حذف ${result.outliersRemoved} داده پرت) از ${result.sourceBreakdown
        .map((s) => s.providerId)
        .join("، ")}. قیمت میانه ${format(result.medianIRR)} و میانگین وزنی ${format(
        result.weightedIRR
      )} ریال است. اعتماد به داده: ${result.reliabilityScore}٪ (${tierFa})، روند بازار ${trendFa}. شاخص تقاضا ${result.demandIndex} و عرضه ${result.supplyIndex}.`
    : `Analysis of "${modelName}" from ${result.usedListingCount} verified listings (after removing ${result.outliersRemoved} outliers) across ${result.sourceBreakdown
        .map((s) => s.providerId)
        .join(", ")}. Median ${format(result.medianIRR)} / weighted ${format(
        result.weightedIRR
      )} IRR. Data reliability ${result.reliabilityScore}% (${result.reliabilityTier}), trend ${trendEn}. Demand ${result.demandIndex}, supply ${result.supplyIndex}.`;
}

function format(n: number): string {
  return n.toLocaleString("en-US");
}
