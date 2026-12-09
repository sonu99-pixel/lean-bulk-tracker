import type { Repo } from "../db/repo";
import type { PlanDay, Settings } from "./types";
import { addDays, weekdayOf, weekStart, weekDays } from "./dates";
import { computeStreaks, dayStatus, isRestDay, scoreDay, totals, trainingDone, type DayInput, type ScoreParts, type DayStatus } from "./scoring";

export interface DaySummary {
  date: string;
  input: DayInput;
  score: ScoreParts;
  status: DayStatus;
  protein: number;
  kcal: number;
}

export async function summarizeRange(repo: Repo, plan: PlanDay[], settings: Settings, from: string, to: string): Promise<DaySummary[]> {
  const { meals, exercises, sessions, days } = await repo.logsInRange(from, to);
  const byDay = new Map<number, PlanDay>(plan.map((p) => [p.weekday, p]));
  const out: DaySummary[] = [];
  // One rest day per Monday-to-Sunday week. Count rest days before `from` in its week so partial ranges stay correct.
  let restUsedWeek = weekStart(from);
  let restUsed = 0;
  if (from !== restUsedWeek) {
    const prior = await repo.logsInRange(restUsedWeek, addDays(from, -1));
    for (let d = restUsedWeek; d < from; d = addDays(d, 1)) {
      const pd = byDay.get(weekdayOf(d));
      if (isRestDay({ kind: pd?.kind ?? "rest", session: prior.sessions.find((x) => x.date === d) })) restUsed += 1;
    }
  }
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const pd = byDay.get(weekdayOf(d));
    if (weekStart(d) !== restUsedWeek) { restUsedWeek = weekStart(d); restUsed = 0; }
    const dm = meals.filter((m) => m.date === d);
    const input: DayInput = {
      date: d,
      kind: pd?.kind ?? "rest",
      plannedMealCount: pd?.meals.length ?? 0,
      meals: dm,
      exercises: exercises.filter((e) => e.date === d),
      session: sessions.find((s) => s.date === d),
      day: days.find((x) => x.date === d),
    };
    if (isRestDay(input)) { input.restAllowed = restUsed === 0; restUsed += 1; }
    const score = scoreDay(input, settings);
    const t = totals(dm);
    out.push({ date: d, input, score, status: dayStatus(score), protein: t.protein, kcal: t.kcal });
  }
  return out;
}

export function streaksFrom(summaries: DaySummary[], todayStr: string) {
  return computeStreaks(summaries.map((s) => ({ date: s.date, status: s.status })), todayStr);
}

export interface WeekSummary {
  start: string;
  avgProtein: number;
  workoutsDone: number;
  workoutsPlanned: number;
  mealsEatenPct: number;
  avgScore: number;
  daysWithData: number;
  focusMin: number;
}

export function summarizeWeek(summaries: DaySummary[], start: string, todayStr: string): WeekSummary {
  const days = weekDays(start).map((d) => summaries.find((s) => s.date === d)).filter((s): s is DaySummary => Boolean(s) && s!.date <= todayStr);
  const withMeals = days.filter((d) => d.input.meals.length > 0);
  const withData = days.filter((d) => d.status !== "none");
  const trainingDays = days.filter((d) => d.input.kind !== "rest");
  const plannedMeals = days.reduce((a, d) => a + d.input.plannedMealCount, 0);
  const eatenMeals = days.reduce((a, d) => a + d.input.meals.filter((m) => m.status !== "skipped").length, 0);
  return {
    start,
    avgProtein: withMeals.length ? withMeals.reduce((a, d) => a + d.protein, 0) / withMeals.length : 0,
    workoutsDone: trainingDays.filter((d) => trainingDone(d.input)).length,
    workoutsPlanned: trainingDays.length,
    mealsEatenPct: plannedMeals ? Math.round((eatenMeals / plannedMeals) * 100) : 0,
    avgScore: withData.length ? withData.reduce((a, d) => a + d.score.total, 0) / withData.length : 0,
    daysWithData: withData.length,
    focusMin: days.reduce((a, d) => a + (d.input.day?.focusMin ?? 0), 0),
  };
}

export interface FocusWeek {
  doneMin: number;
  targetMin: number;
  leftMin: number;
  pct: number;        // 0..100
  full: boolean;
}
/** Weekly focus-hours progress from the week's day logs. */
export function focusWeek(days: { focusMin?: number }[], targetHours: number): FocusWeek {
  const doneMin = days.reduce((a, d) => a + (d.focusMin ?? 0), 0);
  const targetMin = Math.round(targetHours * 60);
  return {
    doneMin,
    targetMin,
    leftMin: Math.max(0, targetMin - doneMin),
    pct: targetMin > 0 ? Math.min(100, Math.round((doneMin / targetMin) * 100)) : 100,
    full: doneMin >= targetMin,
  };
}
export function fmtMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} m`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} m`;
}

export function lastNWeekStarts(todayStr: string, n: number): string[] {
  const thisWeek = weekStart(todayStr);
  return Array.from({ length: n }, (_, i) => addDays(thisWeek, -7 * (n - 1 - i)));
}
