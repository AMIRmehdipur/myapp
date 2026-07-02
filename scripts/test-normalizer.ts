/* Normalizer + variant detection tests. Run: npx tsx scripts/test-normalizer.ts */
import { detectVariant, detectBrand, detectAppleRegion, detectSamsungVariant, detectXiaomiRegion } from "../src/server/core/variantDetector";
import { parseIranianPriceToRial } from "../src/server/core/text";
import { normalizer } from "../src/server/engines/normalizer";
import type { RawListing } from "../src/server/core/domain";

let pass = 0, fail = 0;
function eq(label: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log(`  ok  ${label}`); }
  else { fail++; console.log(`  XX  ${label}\n        got=${g}\n        want=${w}`); }
}

console.log("--- Brand detection ---");
eq("iphone", detectBrand("iPhone 13 Pro 256"), "apple");
eq("galaxy", detectBrand("Samsung Galaxy S24 Ultra"), "samsung");
eq("redmi", detectBrand("Xiaomi Redmi Note 13"), "xiaomi");
eq("nokia->other", detectBrand("Nokia 1280"), "other");

console.log("--- Apple region ---");
eq("LL/A", detectAppleRegion("iphone 15 pro max LL/A 256"), "LL/A (USA)");
eq("ZP/A", detectAppleRegion("آیفون 14 پرو ZP/A دو سیم"), "ZP/A (UAE/HK Dual)");
eq("CH/A", detectAppleRegion("iphone 13 CH/A"), "CH/A (China Dual)");

console.log("--- Samsung variant ---");
eq("SM-S918B", detectSamsungVariant("Samsung SM-S918B Galaxy S23 Ultra").model, "SM-S918B");
eq("SM-S918U", detectSamsungVariant("SM-S918U unlocked").model, "SM-S918U");

console.log("--- Xiaomi region ---");
eq("global", detectXiaomiRegion("Redmi Note 13 Global"), "Global");
eq("china", detectXiaomiRegion("Xiaomi 14 China ROM"), "China");

console.log("--- Storage bucket split ---");
eq("iphone 13 pro 128", detectVariant("iphone 13 pro 128").variant.storage, "128GB");
eq("iphone 13 pro 256", detectVariant("iphone 13 pro 256").variant.storage, "256GB");
eq("1TB", detectVariant("iphone 15 pro max 1TB").variant.storage, "1TB");

console.log("--- Iranian price parsing (-> Rial) ---");
eq("48 million toman", parseIranianPriceToRial("۴۸,۰۰۰,۰۰۰ تومان"), 480000000);
eq("rial explicit", parseIranianPriceToRial("480000000 ریال"), 480000000);
eq("negotiable->null", parseIranianPriceToRial("توافقی"), null);
eq("bare toman heuristic", parseIranianPriceToRial("4800000"), 48000000);

console.log("--- Ad-quality scoring & fake detection ---");
const mk = (over: Partial<RawListing>): RawListing => ({
  providerId: "divar", tier: "tier1_price", externalId: "x1", title: "iphone 13 pro 256",
  priceIRR: 480000000, priceKind: "used", fetchedAt: Date.now(), ...over,
});
eq("photo only=50", normalizer.normalize(mk({ hasImage: true }), []).qualityScore, 50);
eq("photo+imei=80", normalizer.normalize(mk({ hasImage: true, hasImei: true }), []).qualityScore, 80);
eq("photo+invoice=98", normalizer.normalize(mk({ hasImage: true, hasInvoice: true }), []).qualityScore, 98);
eq("deposit ad flagged fake", normalizer.normalize(mk({ title: "iphone 13 بیعانه", hasImage: true }), []).isSuspectedFake, true);
eq("absurdly cheap flagged", normalizer.normalize(mk({ priceIRR: 500000, hasImage: true }), []).isSuspectedFake, true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
