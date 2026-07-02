export type Language = 'en' | 'fa';

export interface PhoneDetails {
  brand: string;
  model: string;
  storage: string;
  ram: string;
  region: string;
  color: string;
  networkVersion: string;
  dualSim: boolean;
  isGlobal: boolean;
  launchDate: string;
  popularityScore: number; // 0-100
  demandScore: number;      // 0-100
  availabilityScore: number;// 0-100
  averageSellingTime: number; // days
  trendDirection: 'up' | 'down' | 'flat';
}

export interface MarketPrices {
  lowestPrice: number;       // IRR
  highestPrice: number;      // IRR
  medianPrice: number;       // IRR
  weightedPrice: number;     // IRR
  confidenceScore: number;   // 0-100
  listingsCount: number;
  sourceBreakdown: {
    source: string;
    avgPrice: number;
    count: number;
  }[];
}

export interface Recommendation {
  quickBuyPrice: number;
  safeBuyPrice: number;
  fairMarketPrice: number;
  quickSellPrice: number;
  normalSellPrice: number;
  maxProfitSellPrice: number;
  estimatedProfit: number;
  profitMargin: number; // percentage
  riskLevel: 'Low' | 'Medium' | 'High';
  status: 'Strong Buy' | 'Buy' | 'Wait' | 'Overpriced' | 'Undervalued';
}

export interface InspectionChecklist {
  lcdReplaced: boolean;
  oledReplaced: boolean;
  batteryReplaced: boolean;
  batteryHealth: number; // e.g. 80
  faceIdUnavailable: boolean;
  touchIdUnavailable: boolean;
  trueToneMissing: boolean;
  motherboardRepaired: boolean;
  icRepaired: boolean;
  backGlassReplaced: boolean;
  frameDent: boolean;
  cameraDamaged: boolean;
  microphoneFaulty: boolean;
  speakerFaulty: boolean;
  chargingIssue: boolean;
  simIssue: boolean;
  wifiIssue: boolean;
  bluetoothIssue: boolean;
  signalIssue: boolean;
  waterDamage: boolean;
  scratches: boolean;
  brokenGlass: boolean;
  burnIn: boolean;
  greenLine: boolean;
  overheating: boolean;
  deadPixels: boolean;
  originalBox: boolean;
  originalCharger: boolean;
  warrantyRemaining: boolean;
  carrierLocked: boolean;
  notRegistered: boolean; // Not registered on Hamta (reg registry in Iran)
}

export interface InspectionResult {
  basePrice: number;
  deductionsTotal: number;
  finalBuyPrice: number;
  finalSellPrice: number;
  repairCostEstimate: number;
  expectedProfit: number;
  confidenceScore: number;
  breakdown: { label: string; amount: number }[];
}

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
  cosmeticGrade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  aiReport: string;
  confidence: number; // 0-100
  suggestedDeductions: number; // IRR
  riskAssessment: 'Low' | 'Medium' | 'High';
}

export interface InventoryItem {
  id: string;
  brand: string;
  model: string;
  specs: string; // e.g. 8/256GB
  imei: string;
  purchasePrice: number;
  sellingPrice?: number;
  repairCost: number;
  accessories: string[];
  purchaseDate: string;
  sellingDate?: string;
  status: 'Purchased' | 'Repairing' | 'Ready to Sell' | 'Sold' | 'Reserved';
  warrantyStatus: string;
  profit?: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  purchaseCount: number;
  salesCount: number;
  tradeInCount: number;
  totalVolume: number; // IRR
  notes: string;
  history: {
    id: string;
    date: string;
    type: 'purchase' | 'sale' | 'trade-in';
    phone: string;
    amount: number;
  }[];
}

export interface HistoricalPricePoint {
  date: string;
  lowestPrice: number;
  highestPrice: number;
  avgPrice: number;
  medianPrice: number;
}
