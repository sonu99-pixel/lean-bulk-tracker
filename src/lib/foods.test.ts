import { describe, it, expect } from "vitest";
import { describePicks, firstQty, FOODS, totalsFromPicks } from "./foods";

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
it("meat curries: weight is bone-in meat, gravy is fixed, default portions apply", () => {
  expect(firstQty(FOODS.find((f) => f.id === "chickencurry")!)).toBe(2.5);
  expect(firstQty(FOODS.find((f) => f.id === "roti")!)).toBe(1);
  expect(totalsFromPicks({ chickencurry: 2.5 })).toEqual({ kcal: 200 + 180, protein: 35 + 3 });
  expect(totalsFromPicks({ muttoncurry: 2 })).toEqual({ kcal: 180 + 200, protein: 28 + 3 });
  expect(totalsFromPicks({ fishcurry: 2 })).toEqual({ kcal: 160 + 150, protein: 30 + 2 });
  expect(describePicks({ chickencurry: 2.5, roti: 4 })).toBe("4 rotis, chicken curry (250 g chicken with bone)");
});
