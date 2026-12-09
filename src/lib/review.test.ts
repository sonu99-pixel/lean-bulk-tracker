import { describe, it, expect } from "vitest";
import { evaluateReview, trendLine, weightChangeOverWeeks, type ReviewInput } from "./review";
import type { BodyLog } from "./types";

const w = (date: string, weightKg: number): BodyLog => ({ date, weightKg });
const waist = (date: string, waistCm: number): BodyLog => ({ date, waistCm });

const base = (over: Partial<ReviewInput> = {}): ReviewInput => ({
  weighIns: [], waists: [], avgScore: 80, avgProtein: 120, asOf: "2026-12-07", proteinFloor: 110, ...over,
});

describe("evaluateReview", () => {
  it("needs 3 weigh-ins", () => {
    const r = evaluateReview(base({ weighIns: [w("2026-11-23", 67), w("2026-11-30", 67.2)] }));
    expect(r.code).toBe("not-enough-data");
  });
  it("suggests adding kcal when weight is flat over 3 weeks and score >= 70", () => {
    const r = evaluateReview(base({
      weighIns: [w("2026-11-16", 67.2), w("2026-11-23", 67.1), w("2026-11-30", 67.0), w("2026-12-07", 67.1)],
      avgScore: 75,
    }));
    expect(r.code).toBe("add-kcal");
    expect(r.text).toContain("200 kcal");
  });
  it("does not suggest adding kcal when score is below 70", () => {
    const r = evaluateReview(base({
      weighIns: [w("2026-11-16", 67.2), w("2026-11-23", 67.1), w("2026-11-30", 67.0), w("2026-12-07", 67.1)],
      avgScore: 60,
    }));
    expect(r.code).toBe("on-track");
  });
  it("suggests trimming when gaining faster than 0.7 kg a month", () => {
    const r = evaluateReview(base({
      weighIns: [w("2026-11-09", 67.0), w("2026-11-16", 67.3), w("2026-11-23", 67.6), w("2026-11-30", 67.9), w("2026-12-07", 68.2)],
    }));
    expect(r.code).toBe("trim-kcal");
    expect(r.text).toContain("150 kcal");
  });
  it("flags waist up 2 cm with weight up", () => {
    const r = evaluateReview(base({
      weighIns: [w("2026-11-09", 67.0), w("2026-11-16", 67.1), w("2026-11-23", 67.2), w("2026-11-30", 67.3), w("2026-12-07", 67.4)],
      waists: [waist("2026-11-09", 80), waist("2026-11-23", 81), waist("2026-12-07", 82.5)],
    }));
    expect(r.code).toBe("waist-flag");
  });
  it("suggests protein when average is below the floor", () => {
    const r = evaluateReview(base({
      weighIns: [w("2026-11-16", 67.0), w("2026-11-23", 67.1), w("2026-11-30", 67.2), w("2026-12-07", 67.3)],
      avgProtein: 95,
    }));
    expect(r.code).toBe("add-protein");
  });
  it("on track otherwise", () => {
    const r = evaluateReview(base({
      weighIns: [w("2026-11-16", 67.0), w("2026-11-23", 67.1), w("2026-11-30", 67.2), w("2026-12-07", 67.3)],
    }));
    expect(r.code).toBe("on-track");
    expect(r.text).toBe("On track. Keep going.");
  });
});

describe("weightChangeOverWeeks", () => {
  it("compares latest to the entry >= n weeks earlier", () => {
    const ws = [w("2026-11-09", 67.0), w("2026-11-16", 67.2), w("2026-11-23", 67.4), w("2026-11-30", 67.6), w("2026-12-07", 67.8)];
    expect(weightChangeOverWeeks(ws, 4)).toBe(0.8);
    expect(weightChangeOverWeeks(ws, 3)).toBeCloseTo(0.6);
  });
  it("undefined with fewer than 2 points", () => {
    expect(weightChangeOverWeeks([w("2026-12-07", 67)], 3)).toBeUndefined();
  });
});

describe("trendLine", () => {
  it("fits a straight line through the last n points", () => {
    const t = trendLine([{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 4 }, { x: 5, y: 5 }], 4);
    expect(t).toEqual([{ x: 2, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 4 }, { x: 5, y: 5 }]);
  });
  it("returns empty with fewer than 2 points", () => {
    expect(trendLine([{ x: 1, y: 1 }])).toEqual([]);
  });
});
