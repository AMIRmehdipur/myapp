/**
 * Text utilities shared by providers and the normalizer.
 *
 * Handles the messy realities of Iranian marketplace text: Persian/Arabic digits,
 * Toman-vs-Rial amounts written in many forms, thousand separators, and free-form
 * titles that mix English and Persian. Pure functions, no dependencies.
 */

// Persian & Arabic-Indic digit maps -> ASCII
const DIGIT_MAP: Record<string, string> = {
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

/** Convert Persian/Arabic digits in a string to ASCII digits. */
export function toEnglishDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (d) => DIGIT_MAP[d] || d);
}

/** Lower-case, trim, collapse whitespace, normalise Arabic ی/ك to Persian. */
export function normalizeText(input: string): string {
  return toEnglishDigits(input)
    .replace(/ي/g, "ی") // Arabic yeh -> Persian yeh
    .replace(/ك/g, "ک") // Arabic kaf -> Persian kaf
    .replace(/\s+/g, " ")
    .trim();
}

const TOMAN_HINT = /(تومان|تومن|toman|ت\b)/i;
const RIAL_HINT = /(ریال|rial)/i;

/**
 * Parse a free-form Iranian price string into an integer number of RIAL.
 *
 * Rules:
 *  - Persian/Arabic digits are supported.
 *  - If the text mentions «تومان»/toman -> multiply by 10 to get Rial.
 *  - If it mentions «ریال»/rial -> already Rial.
 *  - If ambiguous, a large value (>= 100,000,000) is assumed Rial; otherwise Toman.
 *  - Words like «توافقی»/«تماس» (negotiable/call) -> null (no price).
 */
export function parseIranianPriceToRial(raw: string | number | null | undefined): number | null {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? Math.round(raw) : null;

  const text = toEnglishDigits(String(raw)).toLowerCase();
  if (/توافق|تماس|مقطوع نیست|بی\s?قیمت|negotiable|call/i.test(text)) return null;

  const digits = text.replace(/[^\d]/g, "");
  if (!digits) return null;
  let value = Number(digits);
  if (!Number.isFinite(value) || value <= 0) return null;

  if (TOMAN_HINT.test(text) && !RIAL_HINT.test(text)) {
    value *= 10;
  } else if (!RIAL_HINT.test(text)) {
    // Ambiguous unit: use magnitude heuristic. A used phone under ~10M is almost
    // certainly quoted in Toman (i.e. < 10,000,000 Rial is unrealistically cheap).
    if (value < 10_000_000) value *= 10;
  }
  return Math.round(value);
}

/** Storage capacities we recognise, normalised to canonical labels. */
export const STORAGE_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /\b(1\s?tb|1024\s?gb|۱\s?ترابایت)\b/i, label: "1TB" },
  { re: /\b(512\s?gb|512)\b/i, label: "512GB" },
  { re: /\b(256\s?gb|256)\b/i, label: "256GB" },
  { re: /\b(128\s?gb|128)\b/i, label: "128GB" },
  { re: /\b(64\s?gb|64)\b/i, label: "64GB" },
];

export const RAM_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /\b(16\s?gb\s?ram|ram\s?16|16\s?رم)\b/i, label: "16GB" },
  { re: /\b(12\s?gb\s?ram|ram\s?12|12\s?رم)\b/i, label: "12GB" },
  { re: /\b(8\s?gb\s?ram|ram\s?8|8\s?رم)\b/i, label: "8GB" },
  { re: /\b(6\s?gb\s?ram|ram\s?6|6\s?رم)\b/i, label: "6GB" },
];

/** Extract "128/256/512/1TB" style storage tokens from a title. */
export function extractStorage(title: string): string | undefined {
  const t = toEnglishDigits(title);
  for (const p of STORAGE_PATTERNS) if (p.re.test(t)) return p.label;
  return undefined;
}

export function extractRam(title: string): string | undefined {
  const t = toEnglishDigits(title);
  for (const p of RAM_PATTERNS) if (p.re.test(t)) return p.label;
  return undefined;
}
