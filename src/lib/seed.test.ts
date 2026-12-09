import { describe, expect, it } from "vitest";
import { SEED_PLAN } from "./seed";
import { FOODS, totalsFromPicks } from "./foods";

describe("seed plan", () => {
  it("every meal with picks uses known foods and matching totals", () => {
    for (const d of SEED_PLAN) for (const m of d.meals) {
      if (!m.picks) continue;
      for (const id of Object.keys(m.picks)) expect(FOODS.some((f) => f.id === id), `${m.id}: ${id}`).toBe(true);
      expect(totalsFromPicks(m.picks)).toEqual({ kcal: m.kcal, protein: m.protein });
    }
  });
  it("all main meals carry picks", () => {
    for (const d of SEED_PLAN) for (const m of d.meals) expect(m.picks, m.id).toBeDefined();
  });
});
