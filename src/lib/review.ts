import type { BodyLog } from "./types";
import { diffDays } from "./dates";

export interface ReviewInput {
  /** Weigh-ins sorted by date ascending, only entries with weightKg. */
  weighIns: BodyLog[];
  /** Waist entries sorted by date ascending, only entries with waistCm. */
  waists: BodyLog[];
  /** Average daily score over the last 7 days (days with data). */
  avgScore: number;
  /** Average daily protein over last 7 days (days with meal logs). */
  avgProtein: number;
  /** Reference date (the Monday the review is run), YYYY-MM-DD. */
  asOf: string;
  proteinFloor: number;
}

export interface ReviewResult {
  code: "not-enough-data" | "add-kcal" | "trim-kcal" | "waist-flag" | "add-protein" | "on-track";
  text: string;
  weightChange3w?: number;
  weightChange4w?: number;
  monthlyPace?: number;
}

function latestOnOrBefore(entries: BodyLog[], date: string): BodyLog | undefined {
  let best: BodyLog | undefined;
  for (const e of entries) {
    if (e.date <= date) best = e;
    else break;
  }
  return best;
}

/** Weight change between the latest weigh-in and the closest weigh-in at least `weeks` weeks earlier. */
export function weightChangeOverWeeks(weighIns: BodyLog[], weeks: number): number | undefined {
  if (weighIns.length < 2) return undefined;
  const latest = weighIns[weighIns.length - 1];
  const cutoff = diffDays("1970-01-01", latest.date) - weeks * 7;
  // pick the newest entry that is at or before the cutoff; if none, use the oldest if it spans >= weeks-1 weeks
  let base: BodyLog | undefined;
  for (const w of weighIns) {
    if (diffDays("1970-01-01", w.date) <= cutoff) base = w;
  }
  if (!base) {
    const oldest = weighIns[0];
    if (diffDays(oldest.date, latest.date) >= (weeks - 1) * 7) base = oldest;
  }
  if (!base || base.weightKg === undefined || latest.weightKg === undefined) return undefined;
  return Math.round((latest.weightKg - base.weightKg) * 100) / 100;
}

export function evaluateReview(input: ReviewInput): ReviewResult {
  const { weighIns, waists, avgScore, avgProtein, proteinFloor } = input;

  if (weighIns.length < 3) {
    const proteinNote =
      avgProtein > 0 && avgProtein < proteinFloor
        ? ` Protein averaged ${Math.round(avgProtein)} g. Add 1 egg or 2 egg whites at breakfast.`
        : "";
    return {
      code: "not-enough-data",
      text: `Not enough data yet. Log at least 3 Monday weigh-ins to get weight-based suggestions.${proteinNote}`,
    };
  }

  const change3w = weightChangeOverWeeks(weighIns, 3);
  const change4w = weightChangeOverWeeks(weighIns, 4);
  const latest = weighIns[weighIns.length - 1];
  const span4 = (() => {
    const l = latest;
    let base: BodyLog | undefined;
    for (const w of weighIns) if (diffDays(w.date, l.date) >= 28) base = w;
    if (!base) base = weighIns[0];
    return Math.max(7, diffDays(base.date, l.date));
  })();
  const monthlyPace = change4w !== undefined ? (change4w / span4) * 30 : undefined;

  const common = { weightChange3w: change3w, weightChange4w: change4w, monthlyPace };

  if (change3w !== undefined && change3w <= 0 && avgScore >= 70) {
    return {
      code: "add-kcal",
      ...common,
      text: `Weight has not moved in 3 weeks (${fmtKg(change3w)}) while you stayed consistent (score ${Math.round(avgScore)}). Suggest adding about 200 kcal a day, for example 1 extra roti or a banana.`,
    };
  }

  if (monthlyPace !== undefined && monthlyPace > 0.7) {
    return {
      code: "trim-kcal",
      ...common,
      text: `Gaining faster than planned: about ${monthlyPace.toFixed(2)} kg a month pace. Suggest trimming about 150 kcal. Cut lunch rice to ¾ cup first.`,
    };
  }

  if (waists.length >= 2) {
    const latestWaist = latestOnOrBefore(waists, input.asOf) ?? waists[waists.length - 1];
    // Baseline: the newest reading at least 4 weeks before the latest; else the oldest reading at least 2 weeks before.
    const earlier =
      waists.filter((w) => diffDays(w.date, latestWaist.date) >= 28).pop() ??
      waists.find((w) => diffDays(w.date, latestWaist.date) >= 14) ??
      waists[0];
    if (
      earlier !== latestWaist &&
      latestWaist.waistCm !== undefined &&
      earlier.waistCm !== undefined &&
      latestWaist.waistCm - earlier.waistCm >= 2 &&
      change4w !== undefined &&
      change4w > 0
    ) {
      return {
        code: "waist-flag",
        ...common,
        text: `Waist is up ${(latestWaist.waistCm - earlier.waistCm).toFixed(1)} cm with weight up ${fmtKg(change4w)}. Review portions: keep rice moderate and fill half the dinner plate with vegetables.`,
      };
    }
  }

  if (avgProtein > 0 && avgProtein < proteinFloor) {
    return {
      code: "add-protein",
      ...common,
      text: `Protein averaged ${Math.round(avgProtein)} g, below ${proteinFloor} g. Add 1 egg or 2 egg whites at breakfast.`,
    };
  }

  return { code: "on-track", ...common, text: "On track. Keep going." };
}

export function fmtKg(v: number): string {
  const s = v > 0 ? "+" : "";
  return `${s}${v.toFixed(2)} kg`;
}

/** Simple linear-regression trend over the last `n` points; returns a line sampled at each input date. */
export function trendLine(points: { x: number; y: number }[], n = 4): { x: number; y: number }[] {
  const pts = points.slice(-n);
  if (pts.length < 2) return [];
  const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
  const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  let num = 0;
  let den = 0;
  for (const p of pts) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = my - slope * mx;
  return pts.map((p) => ({ x: p.x, y: Math.round((intercept + slope * p.x) * 100) / 100 }));
}
