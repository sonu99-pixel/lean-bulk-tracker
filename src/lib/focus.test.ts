import { describe, it, expect } from "vitest";
import { fmtMin, focusWeek } from "./progress";

describe("focusWeek", () => {
  it("sums minutes across the week and reports what is left", () => {
    const w = focusWeek([{ focusMin: 60 }, { focusMin: 90 }, {}, { focusMin: 0 }], 5);
    expect(w).toEqual({ doneMin: 150, targetMin: 300, leftMin: 150, pct: 50, full: false });
  });
  it("is full at or above the target and never negative", () => {
    const w = focusWeek([{ focusMin: 200 }, { focusMin: 120 }], 5);
    expect(w.full).toBe(true);
    expect(w.leftMin).toBe(0);
    expect(w.pct).toBe(100);
  });
  it("formats minutes", () => {
    expect(fmtMin(45)).toBe("45 m");
    expect(fmtMin(120)).toBe("2 h");
    expect(fmtMin(135)).toBe("2 h 15 m");
  });
});
