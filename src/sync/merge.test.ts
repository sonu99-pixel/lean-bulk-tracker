import { describe, it, expect } from "vitest";
import { forUpload, mergeSnapshots, mergeTable, type Snapshot } from "./merge";

const empty = (): Snapshot => ({ plan: [], rules: [], mealLogs: [], exerciseLogs: [], sessionLogs: [], dayLogs: [], bodyLogs: [], settings: [] });

describe("mergeTable", () => {
  it("newest updatedAt wins and local auto id is preserved", () => {
    const local = [{ id: 7, date: "2026-12-08", mealId: "a", status: "eaten", updatedAt: 100 }];
    const remote = [{ id: 3, date: "2026-12-08", mealId: "a", status: "skipped", updatedAt: 200 }];
    const m = mergeTable("mealLogs", local, remote);
    expect(m).toEqual([{ id: 7, date: "2026-12-08", mealId: "a", status: "skipped", updatedAt: 200 }]);
  });
  it("older remote does not overwrite newer local", () => {
    const local = [{ date: "2026-12-08", waterGlasses: 8, updatedAt: 300 }];
    const remote = [{ date: "2026-12-08", waterGlasses: 2, updatedAt: 200 }];
    expect(mergeTable("dayLogs", local, remote)[0].waterGlasses).toBe(8);
  });
  it("a newer tombstone wins over an older edit", () => {
    const local = [{ date: "2026-12-08", kind: "gym", done: true, updatedAt: 100 }];
    const remote = [{ date: "2026-12-08", kind: "gym", done: true, deleted: true, updatedAt: 150 }];
    expect(mergeTable("sessionLogs", local, remote)[0].deleted).toBe(true);
  });
  it("rows only on one side are kept", () => {
    const m = mergeTable("bodyLogs", [{ date: "2026-12-07", weightKg: 67, updatedAt: 1 }], [{ date: "2026-12-14", weightKg: 67.2, updatedAt: 2 }]);
    expect(m).toHaveLength(2);
  });
  it("rows without updatedAt lose to stamped rows", () => {
    const m = mergeTable("plan", [{ weekday: 1, tag: "Upper" }], [{ weekday: 1, tag: "Push", updatedAt: 5 }]);
    expect(m[0].tag).toBe("Push");
  });
});

describe("mergeSnapshots / forUpload", () => {
  it("merges every table and strips auto ids and photos for upload", () => {
    const local = empty(); local.mealLogs = [{ id: 1, date: "d", mealId: "m", updatedAt: 1 }]; local.bodyLogs = [{ date: "d", weightKg: 67, photo: new Blob(["x"]), updatedAt: 1 }];
    const remote = empty(); remote.settings = [{ id: 1, theme: "dark", updatedAt: 9 }];
    const merged = mergeSnapshots(local, remote);
    expect(merged.settings[0].theme).toBe("dark");
    const up = forUpload(merged);
    expect(up.mealLogs[0]).not.toHaveProperty("id");
    expect(up.bodyLogs[0]).not.toHaveProperty("photo");
    expect(up.settings[0]).toHaveProperty("id", 1);
  });
});
