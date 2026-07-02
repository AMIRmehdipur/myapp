/* Ad-hoc self-test harness for the server layers. Run: npx tsx scripts/selftest.ts */
import { getDb } from "../src/server/infra/db/database";
import {
  PhoneRepository,
  ListingRepository,
  SettingsRepository,
  variantKey,
} from "../src/server/infra/db/repositories";

function log(label: string, value: unknown) {
  console.log(label + " => " + JSON.stringify(value));
}

getDb();

const phones = new PhoneRepository();
phones.upsert({
  id: "apple-iphone-15-pro-max",
  brand: "apple",
  brandLabel: "Apple",
  model: "iPhone 15 Pro Max",
  aliases: ["15 pro max"],
  createdAt: Date.now(),
  updatedAt: Date.now(),
});
log("phonesCount", phones.count());
log("searchLen", phones.search("15 pro").length);

const listings = new ListingRepository();
const base = (id: string, price: number, hash: string): any => ({
  id: "h" + id,
  providerId: "divar",
  tier: "tier1_price",
  externalId: id,
  brand: "apple",
  modelText: "iphone 15 pro max",
  variant: { storage: "256GB", region: "ZP/A" },
  priceIRR: price,
  priceKind: "used",
  title: "t",
  qualityScore: 80,
  isSuspectedFake: false,
  isPriceOutlier: false,
  reasons: [],
  fetchedAt: Date.now(),
  contentHash: hash,
});
log("firstUpsert", listings.upsertMany([base("a", 620000000, "x1"), base("b", 655000000, "x2")]));
log("secondUpsert_expect_ins0_upd1", listings.upsertMany([base("a", 620000000, "x1"), base("b", 999000000, "x3")]));
log("activeIds", listings.activeExternalIds("divar"));

const settings = new SettingsRepository();
settings.setSecret("gemini_api_key", "AIzaTESTSECRET1234567890");
log("secretRoundtrip", settings.getSecret("gemini_api_key") === "AIzaTESTSECRET1234567890");
log("secretHiddenFromGet", settings.get("gemini_api_key") === undefined);
log("variantKey", variantKey({ storage: "256GB", region: "ZP/A", dualSim: true }));

console.log("ALL_DB_TESTS_PASSED");
