import { describe, it, expect } from "vitest";
import { describePicks, totalsFromPicks } from "./foods";

describe("food chart", () => {
  it("sums kcal and protein from picks", () => {
    expect(totalsFromPicks({ roti: 2, chicken: 1.5, dahi: 1 })).toEqual({ kcal: 200 + 248 + 100, protein: 6 + 47 + 5 });
  });
  it("describes picks in a readable way", () => {
    expect(describePicks({ mutton: 1.5, rice: 2, sabzi: 1, dahi: 1 })).toBe("2 cup rice, 1 bowl sabzi, 150 g mutton, 1 bowl dahi");
    expect(describePicks({ egg: 3, eggwhite: 2 })).toBe("3 whole eggs, 2 egg whites");
  });
});

it("egg curry: eggs scale, gravy and potato are a fixed serving", () => {
  expect(totalsFromPicks({ eggcurry: 1 })).toEqual({ kcal: 295, protein: 10 });
  expect(totalsFromPicks({ eggcurry: 3 })).toEqual({ kcal: 445, protein: 22 });
  expect(describePicks({ eggcurry: 3 })).toBe("3 eggs in egg curry");
  expect(describePicks({ eggcurry: 1, roti: 2 })).toBe("2 rotis, 1 egg in egg curry");
});
it("gravy serving adds a fixed amount on top of meat", () => {
  expect(totalsFromPicks({ chicken: 1.5, gravy: 1 })).toEqual({ kcal: 248 + 120, protein: 47 + 2 });
  expect(describePicks({ chicken: 1.5, gravy: 2 })).toBe("150 g chicken, 2 servings curry gravy (onion-tomato, oil)");
});
