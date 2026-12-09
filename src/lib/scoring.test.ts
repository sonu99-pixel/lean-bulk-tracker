import { describe, it, expect } from "vitest";
import { computeStreaks, dayStatus, epley1RM, kcalPoints, scoreDay, totals, type DayInput } from "./scoring";
import { DEFAULT_SETTINGS, type MealLog } from "./types";

const snap = (kcal: number, protein: number) => ({ name: "m", time: "8:00 am", description: "d", kcal, protein });
const eaten = (id: string, kcal: number, protein: number): MealLog => ({ date: "2026-12-07", mealId: id, status: "eaten", snapshot: snap(kcal, protein) });
const skipped = (id: string): MealLog => ({ date: "2026-12-07", mealId: id, status: "skipped", snapshot: snap(500, 30) });

const base = (over: Partial<DayInput> = {}): DayInput => ({
  date: "2026-12-07", kind: "gym", plannedMealCount: 5, meals: [], exercises: [], ...over,
});

describe("totals", () => {
  it("uses snapshot for eaten and actual for changed, zero for skipped", () => {
    const meals: MealLog[] = [
      eaten("a", 400, 20),
      { date: "d", mealId: "b", status: "changed", snapshot: snap(800, 30), actual: { description: "x", kcal: 600, protein: 25 } },
      skipped("c"),
    ];
    expect(totals(meals)).toEqual({ kcal: 1000, protein: 45 });
  });
});

describe("scoreDay", () => {
  it("no data gives 0 and hasData=false on a gym day", () => {
    const s = scoreDay(base(), DEFAULT_SETTINGS);
    expect(s.total).toBe(0);
    expect(s.hasData).toBe(false);
  });
  it("rest day with no data gives 30 automatically but hasData=false", () => {
    const s = scoreDay(base({ kind: "rest", plannedMealCount: 3 }), DEFAULT_SETTINGS);
    expect(s.training).toBe(30);
    expect(s.total).toBe(30);
    expect(s.hasData).toBe(false);
    expect(dayStatus(s)).toBe("none");
  });
  it("all meals skipped: kcal 0, protein 0, hasData true", () => {
    const s = scoreDay(base({ meals: ["a", "b", "c", "d", "e"].map(skipped) }), DEFAULT_SETTINGS);
    expect(s.kcal).toBe(0);
    expect(s.protein).toBe(0);
    expect(s.hasData).toBe(true);
    expect(dayStatus(s)).toBe("low");
  });
  it("0 g protein gives 0 protein points; 200 g caps at 30", () => {
    expect(scoreDay(base({ meals: [eaten("a", 100, 0)] }), DEFAULT_SETTINGS).protein).toBe(0);
    expect(scoreDay(base({ meals: [eaten("a", 100, 200)] }), DEFAULT_SETTINGS).protein).toBe(30);
    expect(scoreDay(base({ meals: [eaten("a", 100, 55)] }), DEFAULT_SETTINGS).protein).toBe(15);
  });
  it("kcal points: full in band, tapering below and above", () => {
    const band: [number, number] = [2200, 2400];
    expect(kcalPoints(2200, band)).toBe(20);
    expect(kcalPoints(2400, band)).toBe(20);
    expect(kcalPoints(1100, band)).toBe(0);
    expect(kcalPoints(1650, band)).toBe(10);
    expect(kcalPoints(2650, band)).toBe(10);
    expect(kcalPoints(2900, band)).toBe(0);
    expect(kcalPoints(0, band)).toBe(0);
  });
  it("a changed meal uses its actual kcal; fewer meals can still score full", () => {
    const meals: MealLog[] = [eaten("a", 1200, 60), { ...eaten("b", 1, 1), status: "changed", actual: { description: "", kcal: 1100, protein: 55 } }, skipped("c")];
    const s = scoreDay(base({ meals, plannedMealCount: 5 }), DEFAULT_SETTINGS);
    expect(s.kcal).toBe(20);
    expect(s.protein).toBe(30);
  });
  it("training: gym needs a done set; swim needs session.done", () => {
    const gym = base({ exercises: [{ date: "d", exerciseId: "x", name: "x", sets: [{ weight: 10, reps: 10, done: false }] }] });
    expect(scoreDay(gym, DEFAULT_SETTINGS).training).toBe(0);
    gym.exercises[0].sets[0].done = true;
    expect(scoreDay(gym, DEFAULT_SETTINGS).training).toBe(30);
    expect(scoreDay(base({ kind: "swim" }), DEFAULT_SETTINGS).training).toBe(0);
    expect(scoreDay(base({ kind: "swim", session: { date: "d", kind: "swim", done: true } }), DEFAULT_SETTINGS).training).toBe(30);
  });
  it("one rest day a week earns 30; a second rest day earns 0; swapping the rest day is fine", () => {
    expect(scoreDay(base({ kind: "gym", session: { date: "d", kind: "rest", done: true } }), DEFAULT_SETTINGS).training).toBe(30);
    expect(scoreDay(base({ kind: "gym", session: { date: "d", kind: "rest", done: true }, restAllowed: false }), DEFAULT_SETTINGS).training).toBe(0);
    expect(scoreDay(base({ kind: "rest", restAllowed: false }), DEFAULT_SETTINGS).training).toBe(0);
    expect(scoreDay(base({ kind: "rest", session: { date: "d", kind: "gym", done: true, muscles: ["Legs"] }, restAllowed: false }), DEFAULT_SETTINGS).training).toBe(30);
    expect(scoreDay(base({ kind: "swim", session: { date: "d", kind: "gym", done: true, muscles: ["Chest"] } }), DEFAULT_SETTINGS).training).toBe(30);
  });
  it("water and sleep are linear to targets and capped", () => {
    expect(scoreDay(base({ day: { date: "d", waterGlasses: 6 } }), DEFAULT_SETTINGS).water).toBe(5);
    expect(scoreDay(base({ day: { date: "d", waterGlasses: 20 } }), DEFAULT_SETTINGS).water).toBe(10);
    expect(scoreDay(base({ day: { date: "d", waterGlasses: 0, sleepHours: 3.5 } }), DEFAULT_SETTINGS).sleep).toBe(5);
    expect(scoreDay(base({ day: { date: "d", waterGlasses: 0, sleepHours: 9 } }), DEFAULT_SETTINGS).sleep).toBe(10);
  });
  it("a full day scores 100", () => {
    const s = scoreDay(
      base({
        meals: ["a", "b", "c", "d", "e"].map((id) => eaten(id, 450, 25)),
        exercises: [{ date: "d", exerciseId: "x", name: "x", sets: [{ weight: 10, reps: 10, done: true }] }],
        day: { date: "d", waterGlasses: 12, sleepHours: 7 },
      }),
      DEFAULT_SETTINGS,
    );
    expect(s.total).toBe(100);
  });
});

describe("computeStreaks", () => {
  it("counts consecutive good days, none in the past breaks, today none is neutral", () => {
    const r = computeStreaks(
      [
        { date: "2026-12-01", status: "good" },
        { date: "2026-12-02", status: "good" },
        { date: "2026-12-03", status: "none" },
        { date: "2026-12-04", status: "good" },
        { date: "2026-12-05", status: "good" },
        { date: "2026-12-06", status: "good" },
        { date: "2026-12-07", status: "none" },
      ],
      "2026-12-07",
    );
    expect(r).toEqual({ current: 3, best: 3 });
  });
  it("a low day breaks the streak even if it is today", () => {
    const r = computeStreaks(
      [
        { date: "2026-12-05", status: "good" },
        { date: "2026-12-06", status: "good" },
        { date: "2026-12-07", status: "low" },
      ],
      "2026-12-07",
    );
    expect(r).toEqual({ current: 0, best: 2 });
  });
  it("ignores future days", () => {
    const r = computeStreaks(
      [{ date: "2026-12-07", status: "good" }, { date: "2026-12-08", status: "good" }],
      "2026-12-07",
    );
    expect(r).toEqual({ current: 1, best: 1 });
  });
});

describe("epley1RM", () => {
  it("returns weight for 1 rep and scales for more", () => {
    expect(epley1RM(100, 1)).toBe(100);
    expect(epley1RM(60, 10)).toBe(80);
    expect(epley1RM(0, 10)).toBe(0);
  });
});
