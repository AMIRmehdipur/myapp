/**
 * First-run seeding of REFERENCE data (not mock market data).
 *
 * Seeds:
 *   - the condition deduction rules (configurable defaults), and
 *   - a small starter catalog of real phone models so search/normalization can match.
 *
 * This contains NO prices and NO fake listings/inventory/customers — market prices are
 * always computed live from providers + the price engine. The catalog only records that
 * these models exist and their common aliases; it grows automatically as models are
 * searched. Seeding is idempotent.
 */

import { getDb } from "./database";
import { ConditionRuleRepository, PhoneRepository } from "./repositories";
import { DEFAULT_CONDITION_RULES } from "../../engines/defaultConditionRules";
import { createLogger } from "../logger";
import type { PhoneModel, Brand } from "../../core/domain";

const log = createLogger("seed");

interface CatalogSeed {
  brand: Brand;
  brandLabel: string;
  model: string;
  aliases: string[];
  launchDate?: string;
}

/** Real, well-known models to bootstrap matching. Prices are NEVER stored here. */
const CATALOG: CatalogSeed[] = [
  { brand: "apple", brandLabel: "Apple", model: "iPhone 15 Pro Max", aliases: ["15 pro max", "iphone15promax", "آیفون 15 پرو مکس"], launchDate: "2023-09" },
  { brand: "apple", brandLabel: "Apple", model: "iPhone 15 Pro", aliases: ["15 pro", "آیفون 15 پرو"], launchDate: "2023-09" },
  { brand: "apple", brandLabel: "Apple", model: "iPhone 15", aliases: ["iphone 15", "آیفون 15"], launchDate: "2023-09" },
  { brand: "apple", brandLabel: "Apple", model: "iPhone 14 Pro Max", aliases: ["14 pro max", "آیفون 14 پرو مکس"], launchDate: "2022-09" },
  { brand: "apple", brandLabel: "Apple", model: "iPhone 13 Pro", aliases: ["13 pro", "آیفون 13 پرو"], launchDate: "2021-09" },
  { brand: "apple", brandLabel: "Apple", model: "iPhone 13", aliases: ["iphone 13", "آیفون 13"], launchDate: "2021-09" },
  { brand: "samsung", brandLabel: "Samsung", model: "Galaxy S24 Ultra", aliases: ["s24 ultra", "sm-s928", "گلکسی اس 24 اولترا"], launchDate: "2024-01" },
  { brand: "samsung", brandLabel: "Samsung", model: "Galaxy S23 Ultra", aliases: ["s23 ultra", "sm-s918", "گلکسی اس 23 اولترا"], launchDate: "2023-02" },
  { brand: "samsung", brandLabel: "Samsung", model: "Galaxy A55", aliases: ["a55", "sm-a556", "گلکسی a55"], launchDate: "2024-03" },
  { brand: "xiaomi", brandLabel: "Xiaomi", model: "Redmi Note 13", aliases: ["redmi note 13", "note 13", "ردمی نوت 13"], launchDate: "2024-01" },
  { brand: "xiaomi", brandLabel: "Xiaomi", model: "Xiaomi 14 Ultra", aliases: ["xiaomi 14 ultra", "14 ultra", "شیائومی 14 اولترا"], launchDate: "2024-02" },
  { brand: "xiaomi", brandLabel: "Xiaomi", model: "Poco X6 Pro", aliases: ["poco x6 pro", "پوکو x6 پرو"], launchDate: "2024-01" },
];

export function seedIfEmpty(): void {
  getDb();
  seedConditionRules();
  seedCatalog();
}

function seedConditionRules(): void {
  const repo = new ConditionRuleRepository();
  if (repo.all().length > 0) return;
  const now = Date.now();
  DEFAULT_CONDITION_RULES.forEach((r, i) => repo.upsert({ ...r, updatedAt: now }, i));
  log.info("Seeded default condition rules", { count: DEFAULT_CONDITION_RULES.length });
}

function seedCatalog(): void {
  const repo = new PhoneRepository();
  if (repo.count() > 0) return;
  const now = Date.now();
  for (const c of CATALOG) {
    const id = `${c.brand}-${c.model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const model: PhoneModel = {
      id,
      brand: c.brand,
      brandLabel: c.brandLabel,
      model: c.model,
      aliases: c.aliases,
      launchDate: c.launchDate,
      createdAt: now,
      updatedAt: now,
    };
    repo.upsert(model);
  }
  log.info("Seeded reference catalog", { count: CATALOG.length });
}
