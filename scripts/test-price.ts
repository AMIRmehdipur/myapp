/* Price engine + statistics tests. Run: npx tsx scripts/test-price.ts */
import { iqrOutliers, median, weightedAverage } from "../src/server/engines/statistics";
import { priceEngine } from "../src/server/engines/priceEngine";
import type { NormalizedListing } from "../src/server/core/domain";

let pass = 0, fail = 0;
function ok(label: string, cond: boolean, detail?: unknown) {
  if (cond) { pass++; console.log(`  ok  ${label}`); }
  else { fail++; console.log(`  XX  ${label}${detail !== undefined ? "  " + JSON.stringify(detail) : ""}`); }
}

console.log("--- IQR outlier removal (spec example) ---");
// [30,31,32,31,30,60,80,5,4] should drop 60,80,5,4
const r = iqrOutliers([30, 31, 32, 31, 30, 60, 80, 5, 4], 1.5);
ok("keeps the cluster ~30-32", JSON.stringify(r.kept.sort((a,b)=>a-b)) === JSON.stringify([30,30,31,31,32]), r.kept);
ok("drops 60,80,5,4", JSON.stringify(r.removed.sort((a,b)=>a-b)) === JSON.stringify([4,5,60,80]), r.removed);

console.log("--- basic stats ---");
ok("median odd", median([1,2,3,4,5]) === 3);
ok("median even", median([10,20,30,40]) === 25);
ok("weighted average", weightedAverage([{value:100,weight:1},{value:200,weight:3}]) === 175);

// Helper to build listings
let idc = 0;
const mk = (price: number, over: Partial<NormalizedListing> = {}): NormalizedListing => ({
  id: "id" + idc++, providerId: over.providerId || "divar", tier: "tier1_price", externalId: "e" + idc,
  brand: "apple", modelText: "iphone 13 pro", variant: { storage: "256GB" },
  priceIRR: price, priceKind: "used", title: "iphone 13 pro 256", qualityScore: over.qualityScore ?? 80,
  isSuspectedFake: false, isPriceOutlier: false, reasons: [], fetchedAt: Date.now(),
  postedAt: Date.now() - 86400000, contentHash: "h" + idc, ...over,
});

console.log("--- Insufficient-data guard ---");
const few = priceEngine.compute([mk(480000000), mk(490000000)], { modelText: "iphone 13 pro" });
ok("< min listings -> insufficientData", few.insufficientData === true);
ok("insufficient message is 'داده کافی نیست'", few.message === "داده کافی نیست");
ok("insufficient -> status Insufficient Data", few.recommendation.status === "Insufficient Data");
ok("insufficient -> red tier", few.reliabilityTier === "red");

console.log("--- Healthy cohort (25 listings) ---");
const cohort: NormalizedListing[] = [];
for (let i = 0; i < 25; i++) cohort.push(mk(480000000 + (i % 5) * 5000000));
cohort.push(mk(50000000)); // outlier low
cohort.push(mk(1500000000)); // outlier high
const res = priceEngine.compute(cohort, { modelText: "iphone 13 pro", variant: { storage: "256GB" } });
ok("not insufficient", res.insufficientData === false);
ok("outliers removed >= 2", res.outliersRemoved >= 2, res.outliersRemoved);
ok("median in sane band", res.medianIRR >= 480000000 && res.medianIRR <= 505000000, res.medianIRR);
ok("weighted present", res.weightedIRR > 0);
ok("confidence 0..100", res.confidenceScore >= 0 && res.confidenceScore <= 100, res.confidenceScore);
ok("reliability 0..100", res.reliabilityScore >= 0 && res.reliabilityScore <= 100, res.reliabilityScore);
ok("distribution has buckets", res.distribution.length > 0);
ok("buy < fair < sell1Month", res.recommendation.safeBuyIRR < res.recommendation.fairMarketIRR && res.recommendation.fairMarketIRR < res.recommendation.sell1MonthIRR);
ok("sell horizons monotonic", res.recommendation.sellTodayIRR <= res.recommendation.sell1MonthIRR);
ok("supply index 0..100", res.supplyIndex >= 0 && res.supplyIndex <= 100);
ok("demand index 0..100", res.demandIndex >= 0 && res.demandIndex <= 100);

console.log("--- High confidence with 200+ listings ---");
const big: NormalizedListing[] = [];
for (let i = 0; i < 220; i++) big.push(mk(480000000 + (i % 10) * 2000000, { providerId: i % 2 ? "sheypoor" : "divar" }));
const bigRes = priceEngine.compute(big, { modelText: "iphone 13 pro" });
ok("200+ -> higher confidence than 25", bigRes.confidenceScore > res.confidenceScore, { big: bigRes.confidenceScore, small: res.confidenceScore });
ok("200+ multi-source -> green/amber", bigRes.reliabilityTier !== "red", bigRes.reliabilityTier);
ok("source breakdown has 2 providers", bigRes.sourceBreakdown.length === 2, bigRes.sourceBreakdown.length);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
