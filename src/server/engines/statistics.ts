/**
 * Pure statistical primitives used by the price engine.
 *
 * No simple mean is exposed as a "market price" anywhere — the spec forbids it. These are
 * the building blocks: median, weighted median/average, IQR outlier fencing, histogram.
 */

export function median(sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Percentile via linear interpolation on a pre-sorted ascending array. */
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

export interface OutlierResult {
  kept: number[];
  removed: number[];
  lowerFence: number;
  upperFence: number;
}

/**
 * Tukey IQR outlier fencing. Values outside [Q1 - k·IQR, Q3 + k·IQR] are removed.
 * This is what turns [30,31,32,31,30,60,80,5,4] into [30,31,32,31,30] — dropping 60,80,5,4.
 */
export function iqrOutliers(values: number[], k = 1.5): OutlierResult {
  if (values.length < 4) {
    return { kept: [...values], removed: [], lowerFence: -Infinity, upperFence: Infinity };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = percentile(sorted, 25);
  const q3 = percentile(sorted, 75);
  const iqr = q3 - q1;
  const lowerFence = q1 - k * iqr;
  const upperFence = q3 + k * iqr;
  const kept: number[] = [];
  const removed: number[] = [];
  for (const v of values) {
    if (v < lowerFence || v > upperFence) removed.push(v);
    else kept.push(v);
  }
  return { kept, removed, lowerFence, upperFence };
}

export interface WeightedPoint {
  value: number;
  weight: number;
}

/** Weighted arithmetic average (weights need not sum to 1). */
export function weightedAverage(points: WeightedPoint[]): number {
  let sw = 0;
  let swv = 0;
  for (const p of points) {
    if (p.weight <= 0) continue;
    sw += p.weight;
    swv += p.weight * p.value;
  }
  return sw > 0 ? swv / sw : 0;
}

/** Weighted median: the value where cumulative weight crosses half of total. */
export function weightedMedian(points: WeightedPoint[]): number {
  const valid = points.filter((p) => p.weight > 0).sort((a, b) => a.value - b.value);
  if (valid.length === 0) return 0;
  const total = valid.reduce((s, p) => s + p.weight, 0);
  let cum = 0;
  for (const p of valid) {
    cum += p.weight;
    if (cum >= total / 2) return p.value;
  }
  return valid[valid.length - 1].value;
}

export function min(values: number[]): number {
  return values.length ? Math.min(...values) : 0;
}
export function max(values: number[]): number {
  return values.length ? Math.max(...values) : 0;
}

/** Build a fixed-bucket histogram for the price distribution chart. */
export function histogram(values: number[], buckets = 8): { bucketIRR: number; count: number }[] {
  if (values.length === 0) return [];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (hi === lo) return [{ bucketIRR: lo, count: values.length }];
  const width = (hi - lo) / buckets;
  const out = Array.from({ length: buckets }, (_v, i) => ({
    bucketIRR: Math.round(lo + width * i),
    count: 0,
  }));
  for (const v of values) {
    let idx = Math.floor((v - lo) / width);
    if (idx >= buckets) idx = buckets - 1;
    if (idx < 0) idx = 0;
    out[idx].count += 1;
  }
  return out;
}

/** Exponential recency weight with a configurable half-life (in days). */
export function recencyWeight(ageDays: number, halfLifeDays: number): number {
  if (ageDays <= 0) return 1;
  return Math.pow(0.5, ageDays / Math.max(0.5, halfLifeDays));
}

/** Simple linear-regression slope over (x=index, y=value) to detect trend direction. */
export function trendSlope(series: number[]): number {
  const n = series.length;
  if (n < 2) return 0;
  const meanX = (n - 1) / 2;
  const meanY = series.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (series[i] - meanY);
    den += (i - meanX) ** 2;
  }
  return den === 0 ? 0 : num / den;
}
