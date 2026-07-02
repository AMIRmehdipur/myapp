/**
 * Default condition deduction rules.
 *
 * Every inspection condition from the spec gets its own configurable rule supporting
 * either a FIXED Rial deduction or a PERCENT-of-base deduction. These seed the DB on
 * first run; the shop owner can then edit any value/type from Settings and the change
 * immediately flows into Market/Buy/Sell/Profit/Risk/Confidence recomputation.
 *
 * `repairShare` is the fraction of the deduction that represents a repairable defect
 * (used to estimate repair cost separately from pure value loss).
 */

import type { ConditionRule } from "../core/domain";

type Seed = Omit<ConditionRule, "updatedAt">;

export const DEFAULT_CONDITION_RULES: Seed[] = [
  // ---- Display ----
  { key: "lcdReplaced", labelEn: "LCD Screen Replaced", labelFa: "ال‌سی‌دی تعویض‌شده", category: "display", type: "percent", value: 12, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "oledReplaced", labelEn: "OLED Screen Replaced (Non-Original)", labelFa: "OLED تعویض‌شده (غیراصلی)", category: "display", type: "percent", value: 20, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "brokenGlass", labelEn: "Cracked Glass", labelFa: "شیشه شکسته", category: "display", type: "percent", value: 15, repairShare: 0.8, enabled: true, isToggle: true },
  { key: "scratches", labelEn: "Screen/Body Scratches", labelFa: "خط و خش", category: "cosmetic", type: "percent", value: 4, repairShare: 0.2, enabled: true, isToggle: true },
  { key: "burnIn", labelEn: "Display Burn-in", labelFa: "سایه/برن روی نمایشگر", category: "display", type: "fixed", value: 7_000_000, repairShare: 0.6, enabled: true, isToggle: true },
  { key: "greenLine", labelEn: "Green/Pink Line", labelFa: "خط سبز/صورتی", category: "display", type: "fixed", value: 12_000_000, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "deadPixels", labelEn: "Dead Pixels", labelFa: "پیکسل سوخته", category: "display", type: "fixed", value: 6_000_000, repairShare: 0.6, enabled: true, isToggle: true },
  { key: "trueToneMissing", labelEn: "True Tone Missing", labelFa: "فقدان True Tone", category: "display", type: "fixed", value: 2_000_000, repairShare: 0.3, enabled: true, isToggle: true },

  // ---- Board / internal ----
  { key: "motherboardRepaired", labelEn: "Motherboard Repaired", labelFa: "برد تعمیر‌شده", category: "board", type: "percent", value: 25, repairShare: 0.5, enabled: true, isToggle: true },
  { key: "icRepaired", labelEn: "Power/Baseband IC Replaced", labelFa: "تعویض آی‌سی", category: "board", type: "fixed", value: 12_000_000, repairShare: 0.6, enabled: true, isToggle: true },
  { key: "waterDamage", labelEn: "Water/Liquid Damage", labelFa: "آب‌خوردگی", category: "board", type: "percent", value: 22, repairShare: 0.4, enabled: true, isToggle: true },
  { key: "overheating", labelEn: "Overheating", labelFa: "داغ‌کردن غیرعادی", category: "board", type: "fixed", value: 4_000_000, repairShare: 0.5, enabled: true, isToggle: true },

  // ---- Components ----
  { key: "batteryReplaced", labelEn: "Battery Replaced", labelFa: "باتری تعویض‌شده", category: "component", type: "fixed", value: 2_500_000, repairShare: 0.8, enabled: true, isToggle: true },
  { key: "batteryHealthLow", labelEn: "Battery Health < 80%", labelFa: "سلامت باتری زیر ۸۰٪", category: "component", type: "fixed", value: 3_000_000, repairShare: 0.9, enabled: true, isToggle: true },
  { key: "faceIdUnavailable", labelEn: "Face ID / Iris Broken", labelFa: "خرابی فیس‌آیدی", category: "component", type: "percent", value: 12, repairShare: 0.4, enabled: true, isToggle: true },
  { key: "touchIdUnavailable", labelEn: "Touch ID Broken", labelFa: "خرابی اثر انگشت", category: "component", type: "fixed", value: 6_000_000, repairShare: 0.4, enabled: true, isToggle: true },
  { key: "backGlassReplaced", labelEn: "Back Glass Replaced", labelFa: "درب پشت تعویض‌شده", category: "cosmetic", type: "fixed", value: 3_500_000, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "frameDent", labelEn: "Frame Dent/Bend", labelFa: "ضربه/دفرمگی فریم", category: "cosmetic", type: "fixed", value: 2_500_000, repairShare: 0.3, enabled: true, isToggle: true },
  { key: "cameraDamaged", labelEn: "Camera Lens Damaged", labelFa: "آسیب لنز دوربین", category: "component", type: "fixed", value: 8_000_000, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "microphoneFaulty", labelEn: "Microphone Faulty", labelFa: "خرابی میکروفون", category: "component", type: "fixed", value: 1_500_000, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "speakerFaulty", labelEn: "Speaker Faulty", labelFa: "خرابی اسپیکر", category: "component", type: "fixed", value: 1_500_000, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "chargingIssue", labelEn: "Charging Port Faulty", labelFa: "خرابی سوکت شارژ", category: "component", type: "fixed", value: 2_000_000, repairShare: 0.7, enabled: true, isToggle: true },
  { key: "simIssue", labelEn: "SIM Slot Faulty", labelFa: "خرابی خشاب سیم", category: "component", type: "fixed", value: 4_000_000, repairShare: 0.6, enabled: true, isToggle: true },
  { key: "wifiIssue", labelEn: "WiFi Weak/Faulty", labelFa: "ضعف/خرابی وای‌فای", category: "component", type: "fixed", value: 3_000_000, repairShare: 0.6, enabled: true, isToggle: true },
  { key: "bluetoothIssue", labelEn: "Bluetooth Dropping", labelFa: "قطعی بلوتوث", category: "component", type: "fixed", value: 1_500_000, repairShare: 0.6, enabled: true, isToggle: true },
  { key: "signalIssue", labelEn: "Baseband/Signal Unstable", labelFa: "پرش آنتن/بیس‌باند", category: "board", type: "fixed", value: 7_000_000, repairShare: 0.5, enabled: true, isToggle: true },

  // ---- Documentation / carrier / registry ----
  { key: "missingBox", labelEn: "Missing Retail Box", labelFa: "نبود کارتن", category: "documentation", type: "fixed", value: 5_000_000, repairShare: 0, enabled: true, isToggle: true },
  { key: "missingCharger", labelEn: "Missing Original Charger", labelFa: "نبود شارژر اصلی", category: "documentation", type: "fixed", value: 2_000_000, repairShare: 0, enabled: true, isToggle: true },
  { key: "carrierLocked", labelEn: "Carrier Locked", labelFa: "لاک اپراتور", category: "documentation", type: "percent", value: 8, repairShare: 0, enabled: true, isToggle: true },
  { key: "notRegistered", labelEn: "Not Registered (Hamta)", labelFa: "عدم رجیستری همتا", category: "documentation", type: "percent", value: 28, repairShare: 0, enabled: true, isToggle: true },
  { key: "noWarranty", labelEn: "No Active Warranty", labelFa: "بدون گارانتی فعال", category: "documentation", type: "fixed", value: 1_500_000, repairShare: 0, enabled: true, isToggle: true },
];
