import { PhoneDetails, MarketPrices, Recommendation, HistoricalPricePoint, InventoryItem, Customer } from "./types";

export interface PhoneSeed {
  details: PhoneDetails;
  prices: MarketPrices;
  recommendation: Recommendation;
  history: HistoricalPricePoint[];
}

export const initialPhonesData: Record<string, PhoneSeed> = {
  "Redmi Note 13 4G 8/256 Global": {
    details: {
      brand: "Xiaomi / Redmi",
      model: "Redmi Note 13 4G Global",
      storage: "256 GB",
      ram: "8 GB",
      region: "Global (Singapore/EU)",
      color: "Midnight Black",
      networkVersion: "4G LTE",
      dualSim: true,
      isGlobal: true,
      launchDate: "Jan 2024",
      popularityScore: 88,
      demandScore: 92,
      availabilityScore: 75,
      averageSellingTime: 4,
      trendDirection: "up"
    },
    prices: {
      lowestPrice: 85000000,   // IRR (e.g. 8.5M Toman = 85,000,000 Rial)
      highestPrice: 98000000,
      medianPrice: 91000000,
      weightedPrice: 91500000,
      confidenceScore: 94,
      listingsCount: 42,
      sourceBreakdown: [
        { source: "Divar (Verified Classifieds)", avgPrice: 90500000, count: 18 },
        { source: "Torob Scrap Index", avgPrice: 92000000, count: 12 },
        { source: "Repair Network Listings", avgPrice: 89000000, count: 6 },
        { source: "Social Storefronts", avgPrice: 94500000, count: 6 }
      ]
    },
    recommendation: {
      quickBuyPrice: 78000000,
      safeBuyPrice: 83000000,
      fairMarketPrice: 91000000,
      quickSellPrice: 89000000,
      normalSellPrice: 94000000,
      maxProfitSellPrice: 98000000,
      estimatedProfit: 11000000,
      profitMargin: 13.25,
      riskLevel: "Low",
      status: "Strong Buy"
    },
    history: [
      { date: "06-10", lowestPrice: 81000000, highestPrice: 93000000, avgPrice: 87000000, medianPrice: 86500000 },
      { date: "06-15", lowestPrice: 82000000, highestPrice: 94000000, avgPrice: 88500000, medianPrice: 88000000 },
      { date: "06-20", lowestPrice: 83500000, highestPrice: 95500000, avgPrice: 89800000, medianPrice: 89500000 },
      { date: "06-25", lowestPrice: 84000000, highestPrice: 97000000, avgPrice: 90500000, medianPrice: 90000000 },
      { date: "06-30", lowestPrice: 85000000, highestPrice: 98000000, avgPrice: 91500000, medianPrice: 91000000 }
    ]
  },
  "iPhone 15 Pro Max 256GB": {
    details: {
      brand: "Apple",
      model: "iPhone 15 Pro Max",
      storage: "256 GB",
      ram: "8 GB",
      region: "ZA/A (Dual Physical SIM)",
      color: "Natural Titanium",
      networkVersion: "5G",
      dualSim: true,
      isGlobal: true,
      launchDate: "Sep 2023",
      popularityScore: 97,
      demandScore: 95,
      availabilityScore: 60,
      averageSellingTime: 2,
      trendDirection: "up"
    },
    prices: {
      lowestPrice: 620000000,  // 62M Toman = 620,000,000 Rial
      highestPrice: 690000000,
      medianPrice: 655000000,
      weightedPrice: 658000000,
      confidenceScore: 96,
      listingsCount: 89,
      sourceBreakdown: [
        { source: "Divar (Verified Classifieds)", avgPrice: 652000000, count: 35 },
        { source: "Torob Scrap Index", avgPrice: 665000000, count: 28 },
        { source: "Repair Network Listings", avgPrice: 640000000, count: 14 },
        { source: "Social Storefronts", avgPrice: 680000000, count: 12 }
      ]
    },
    recommendation: {
      quickBuyPrice: 585000000,
      safeBuyPrice: 610000000,
      fairMarketPrice: 655000000,
      quickSellPrice: 645000000,
      normalSellPrice: 670000000,
      maxProfitSellPrice: 695000000,
      estimatedProfit: 60000000,
      profitMargin: 9.8,
      riskLevel: "Low",
      status: "Buy"
    },
    history: [
      { date: "06-10", lowestPrice: 590000000, highestPrice: 660000000, avgPrice: 625000000, medianPrice: 622000000 },
      { date: "06-15", lowestPrice: 600000000, highestPrice: 670000000, avgPrice: 638000000, medianPrice: 635000000 },
      { date: "06-20", lowestPrice: 610000000, highestPrice: 680000000, avgPrice: 649000000, medianPrice: 645000000 },
      { date: "06-25", lowestPrice: 615000000, highestPrice: 685000000, avgPrice: 652000000, medianPrice: 650000000 },
      { date: "06-30", lowestPrice: 620000000, highestPrice: 690000000, avgPrice: 658000000, medianPrice: 655000000 }
    ]
  },
  "Samsung Galaxy S24 Ultra 512GB": {
    details: {
      brand: "Samsung",
      model: "Galaxy S24 Ultra",
      storage: "512 GB",
      ram: "12 GB",
      region: "Global (Vietnam)",
      color: "Titanium Gray",
      networkVersion: "5G",
      dualSim: true,
      isGlobal: true,
      launchDate: "Jan 2024",
      popularityScore: 94,
      demandScore: 89,
      availabilityScore: 68,
      averageSellingTime: 3,
      trendDirection: "flat"
    },
    prices: {
      lowestPrice: 510000000,
      highestPrice: 560000000,
      medianPrice: 535000000,
      weightedPrice: 532000000,
      confidenceScore: 92,
      listingsCount: 54,
      sourceBreakdown: [
        { source: "Divar (Verified Classifieds)", avgPrice: 530000000, count: 22 },
        { source: "Torob Scrap Index", avgPrice: 542000000, count: 18 },
        { source: "Repair Network Listings", avgPrice: 515000000, count: 8 },
        { source: "Social Storefronts", avgPrice: 555000000, count: 6 }
      ]
    },
    recommendation: {
      quickBuyPrice: 470000000,
      safeBuyPrice: 495000000,
      fairMarketPrice: 532000000,
      quickSellPrice: 520000000,
      normalSellPrice: 545000000,
      maxProfitSellPrice: 565000000,
      estimatedProfit: 50000000,
      profitMargin: 10.1,
      riskLevel: "Medium",
      status: "Buy"
    },
    history: [
      { date: "06-10", lowestPrice: 512000000, highestPrice: 565000000, avgPrice: 538000000, medianPrice: 536000000 },
      { date: "06-15", lowestPrice: 510000000, highestPrice: 562000000, avgPrice: 536000000, medianPrice: 534000000 },
      { date: "06-20", lowestPrice: 508000000, highestPrice: 560000000, avgPrice: 534000000, medianPrice: 532000000 },
      { date: "06-25", lowestPrice: 510000000, highestPrice: 560000000, avgPrice: 533000000, medianPrice: 532000000 },
      { date: "06-30", lowestPrice: 510000000, highestPrice: 560000000, avgPrice: 532000000, medianPrice: 535000000 }
    ]
  }
};

export const initialInventory: InventoryItem[] = [
  {
    id: "lot-101",
    brand: "Apple",
    model: "iPhone 15 Pro Max",
    specs: "256GB Natural Titanium",
    imei: "359872110482931",
    purchasePrice: 605000000,
    sellingPrice: 660000000,
    repairCost: 5000000,
    accessories: ["Box", "Original Cable"],
    purchaseDate: "2026-06-18",
    sellingDate: "2026-06-28",
    status: "Sold",
    warrantyStatus: "6 Months Active Store Warranty",
    profit: 50000000
  },
  {
    id: "lot-102",
    brand: "Xiaomi",
    model: "Redmi Note 13 4G",
    specs: "8/256GB Midnight Black",
    imei: "860459321482955",
    purchasePrice: 79000000,
    repairCost: 0,
    accessories: ["Box", "Original 33W Charger", "Protective Case"],
    purchaseDate: "2026-06-27",
    status: "Ready to Sell",
    warrantyStatus: "Official Avang Warranty (14 Months Remaining)"
  },
  {
    id: "lot-103",
    brand: "Samsung",
    model: "Galaxy S24 Ultra",
    specs: "12/512GB Titanium Gray",
    imei: "352948110593821",
    purchasePrice: 485000000,
    repairCost: 15000000,
    accessories: ["Box"],
    purchaseDate: "2026-06-29",
    status: "Repairing",
    warrantyStatus: "Out of Warranty (Damaged USB Port repair)"
  },
  {
    id: "lot-104",
    brand: "Apple",
    model: "iPhone 13 Pro",
    specs: "128GB Sierra Blue",
    imei: "354928114829105",
    purchasePrice: 380000000,
    sellingPrice: 430000000,
    repairCost: 8000000,
    accessories: ["Box", "Original Cable"],
    purchaseDate: "2026-06-20",
    sellingDate: "2026-06-25",
    status: "Sold",
    warrantyStatus: "Store Warranty 1 Month",
    profit: 42000000
  },
  {
    id: "lot-105",
    brand: "Samsung",
    model: "Galaxy A55 5G",
    specs: "8/256GB Awesome Navy",
    imei: "352059381593855",
    purchasePrice: 145000000,
    repairCost: 0,
    accessories: ["Box", "OEM Charger"],
    purchaseDate: "2026-06-30",
    status: "Reserved",
    warrantyStatus: "Official Darsoo Warranty (18 Months Remaining)"
  }
];

export const initialCustomers: Customer[] = [
  {
    id: "cust-1",
    name: "Alireza Hosseini",
    phone: "09121234567",
    purchaseCount: 3,
    salesCount: 2,
    tradeInCount: 1,
    totalVolume: 1850000000,
    notes: "Premium B2B trader, buys in lot volumes. Pays cash or instant bank transfer. Highly reliable.",
    history: [
      { id: "tx-1", date: "2026-06-15", type: "purchase", phone: "iPhone 15 Pro Max 256GB", amount: 660000000 },
      { id: "tx-2", date: "2026-06-18", type: "sale", phone: "Galaxy S23 Ultra", amount: 390000000 },
      { id: "tx-3", date: "2026-06-28", type: "trade-in", phone: "Redmi Note 13 + Cash for iPhone 13 Pro", amount: 430000000 }
    ]
  },
  {
    id: "cust-2",
    name: "Maryam Karimi",
    phone: "09359876543",
    purchaseCount: 1,
    salesCount: 0,
    tradeInCount: 0,
    totalVolume: 94000000,
    notes: "End-consumer. Purchased Redmi Note 13 4G Lot. Requested screen protector install.",
    history: [
      { id: "tx-4", date: "2026-06-29", type: "purchase", phone: "Redmi Note 13 4G 8/256GB", amount: 94000000 }
    ]
  },
  {
    id: "cust-3",
    name: "Mohammad Rezaei (Kandovan Mobile)",
    phone: "09194561234",
    purchaseCount: 8,
    salesCount: 12,
    tradeInCount: 5,
    totalVolume: 4200000000,
    notes: "Sub-dealer located in Alaeddin Passage. Heavy trade volumes, provides high grading accuracy.",
    history: [
      { id: "tx-5", date: "2026-06-20", type: "sale", phone: "5x iPhone 11 Bulk", amount: 850000000 },
      { id: "tx-6", date: "2026-06-22", type: "purchase", phone: "2x S24 Ultra Vietnam Lots", amount: 1080000000 }
    ]
  }
];
