import { describe, it, expect, beforeEach } from "vitest";
import { TrackerDB, ensureSeeded } from "./db";
import { makeRepo } from "./repo";

let db: TrackerDB;
let repo: ReturnType<typeof makeRepo>;

beforeEach(async () => {
  db = new TrackerDB(`test-${Math.random()}`);
  await ensureSeeded(db);
  repo = makeRepo(db);
});

describe("plan edits do not alter past logs", () => {
  it("keeps the snapshot when the plan meal changes", async () => {
    const plan = await repo.getPlanDay("2026-12-07"); // Monday
    const lunch = plan!.meals.find((m) => m.id === "mon-lunch")!;
    await repo.setMealStatus("2026-12-07", lunch, "eaten");

    await repo.savePlanDay({ ...plan!, meals: plan!.meals.map((m) => (m.id === lunch.id ? { ...m, kcal: 500, protein: 10 } : m)) });

    const logs = await repo.getMealLogs("2026-12-07");
    expect(logs[0].snapshot.kcal).toBe(820);
    expect(logs[0].snapshot.protein).toBe(34);

    // re-marking the same meal on the same day keeps the original snapshot too
    const updated = (await repo.getPlanDay("2026-12-07"))!.meals.find((m) => m.id === "mon-lunch")!;
    await repo.setMealStatus("2026-12-07", updated, "skipped");
    const logs2 = await repo.getMealLogs("2026-12-07");
    expect(logs2).toHaveLength(1);
    expect(logs2[0].status).toBe("skipped");
    expect(logs2[0].snapshot.kcal).toBe(820);
  });
});

describe("export / import", () => {
  it("round-trips all data", async () => {
    await repo.updateDayLog("2026-12-07", { waterGlasses: 8, sleepHours: 7.5 });
    await repo.updateBodyLog("2026-12-07", { weightKg: 67.3 });
    const dump = await repo.exportAll();

    const fresh = new TrackerDB(`test-${Math.random()}`);
    const freshRepo = makeRepo(fresh);
    await freshRepo.importAll(JSON.parse(JSON.stringify(dump)));
    expect(await freshRepo.getDayLog("2026-12-07")).toMatchObject({ waterGlasses: 8, sleepHours: 7.5 });
    expect(await freshRepo.getBodyLog("2026-12-07")).toMatchObject({ weightKg: 67.3 });
    expect((await freshRepo.getPlan()).length).toBe(7);
  });
  it("rejects a foreign file", async () => {
    await expect(repo.importAll({ hello: 1 })).rejects.toThrow();
  });
});

describe("exercise prefill", () => {
  it("returns the most recent earlier session", async () => {
    const ex = { id: "mon-1", name: "Machine chest press", sets: 3, reps: "8-12" };
    await repo.saveExerciseLog("2026-11-23", ex, [{ weight: 40, reps: 10, done: true }]);
    await repo.saveExerciseLog("2026-11-30", ex, [{ weight: 42.5, reps: 10, done: true }]);
    const last = await repo.lastExerciseLog("mon-1", "2026-12-07");
    expect(last?.date).toBe("2026-11-30");
    expect(last?.sets[0].weight).toBe(42.5);
  });
});

describe("tombstones", () => {
  it("cleared rows are hidden from reads but kept with deleted=true and a newer stamp", async () => {
    const plan = await repo.getPlanDay("2026-12-07");
    const meal = plan!.meals[0];
    await repo.setMealStatus("2026-12-07", meal, "eaten");
    const before = (await db.mealLogs.toArray())[0].updatedAt!;
    await new Promise((r) => setTimeout(r, 2));
    await repo.clearMealStatus("2026-12-07", meal.id);
    expect(await repo.getMealLogs("2026-12-07")).toEqual([]);
    const raw = await db.mealLogs.toArray();
    expect(raw).toHaveLength(1);
    expect(raw[0].deleted).toBe(true);
    expect(raw[0].updatedAt!).toBeGreaterThan(before);
    // re-marking revives the same row
    await repo.setMealStatus("2026-12-07", meal, "skipped");
    expect((await repo.getMealLogs("2026-12-07"))[0].status).toBe("skipped");
    expect(await db.mealLogs.count()).toBe(1);
    // sessions and day logs too
    await repo.setSession("2026-12-07", "swim", true);
    await repo.clearSession("2026-12-07");
    expect(await repo.getSession("2026-12-07")).toBeUndefined();
    expect((await repo.logsInRange("2026-12-07", "2026-12-07")).sessions).toEqual([]);
  });
});

describe("seed migration", () => {
  it("rewrites unedited old seed meals to curry wording, leaves edited ones alone", async () => {
    const { TrackerDB, ensureSeeded } = await import("./db");
    const { SEED_PLAN } = await import("../lib/seed");
    const db = new TrackerDB("mig-test");
    const old = SEED_PLAN.map((d) => ({ ...d, meals: d.meals.map((m) => (m.id === "mon-dinner" ? { ...m, description: "200 to 250 g chicken, 4 roti, sabzi, 1 bowl dahi", kcal: 850, protein: 64 } : m.id === "tue-dinner" ? { ...m, description: "my own fish thing", kcal: 500, protein: 40 } : m)) }));
    await db.plan.bulkPut(old);
    await db.meta.put({ key: "seeded", value: "x" });
    await ensureSeeded(db);
    const mon = (await db.plan.get(1))!.meals.find((m) => m.id === "mon-dinner")!;
    const tue = (await db.plan.get(2))!.meals.find((m) => m.id === "tue-dinner")!;
    expect(mon.description).toMatch(/^Chicken curry/);
    expect(mon.kcal).toBe(1108);
    expect(mon.picks).toEqual({ chickencurry: 2.5, roti: 4, sabzi: 1, dahi: 1 });
    expect(tue.description).toBe("my own fish thing");
    await db.delete();
  });
});

describe("meal picks", () => {
  it("stores the food-chart picks with a changed meal so they can be reopened", async () => {
    const { TrackerDB } = await import("./db");
    const { makeRepo } = await import("./repo");
    const db = new TrackerDB("picks-test");
    const r = makeRepo(db);
    const meal = { id: "m1", time: "7 pm", name: "Dinner", description: "x", kcal: 100, protein: 10 };
    await r.setMealStatus("2026-12-09", meal, "changed", { description: "2 rotis", kcal: 200, protein: 6, picks: { roti: 2 } });
    const logs = await r.getMealLogs("2026-12-09");
    expect(logs[0].actual?.picks).toEqual({ roti: 2 });
    await db.delete();
  });
});
