import { describe, it, expect } from "vitest";
import { TrackerDB, ensureSeeded } from "../db/db";
import { makeRepo } from "../db/repo";
import { summarizeRange } from "./progress";
import { DEFAULT_SETTINGS } from "./types";

describe("one rest day per week", () => {
  it("first rest day scores 30, a later one 0, and the next week resets", async () => {
    const db = new TrackerDB(`rest-${Math.random()}`);
    await ensureSeeded(db);
    const repo = makeRepo(db);
    const plan = await repo.getPlan();
    // Week of Mon 2026-12-07. Rest on Wed (chosen), Sat is planned rest.
    await repo.setSession("2026-12-09", "rest", true);
    const s = await summarizeRange(repo, plan, DEFAULT_SETTINGS, "2026-12-07", "2026-12-20");
    const by = Object.fromEntries(s.map((d) => [d.date, d.score.training]));
    expect(by["2026-12-09"]).toBe(30); // Wednesday rest, first of the week
    expect(by["2026-12-12"]).toBe(0);  // Saturday planned rest, already used
    expect(by["2026-12-19"]).toBe(30); // next week's Saturday, fresh allowance
    // partial range starting mid-week still sees Wednesday's rest
    const part = await summarizeRange(repo, plan, DEFAULT_SETTINGS, "2026-12-11", "2026-12-13");
    expect(part.find((d) => d.date === "2026-12-12")!.score.training).toBe(0);
  });
});
