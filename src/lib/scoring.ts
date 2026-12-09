import type { DayKind, DayLog, ExerciseLog, MealLog, SessionLog, Settings } from "./types";

export interface DayInput {
  date: string;
  kind: DayKind;
  plannedMealCount: number;
  meals: MealLog[];
  exercises: ExerciseLog[];
  session?: SessionLog;
  day?: DayLog;
  /** False when this week already used its one rest day before this date. Default true. */
  restAllowed?: boolean;
}

export interface ScoreParts {
  training: number;
  protein: number;
  /** Calorie points: full inside the target band, tapering below and above. */
  kcal: number;
  water: number;
  sleep: number;
  total: number;
  hasData: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Protein and kcal eaten for a day from the meal logs. "changed" uses actual, "eaten" uses snapshot. */
export function totals(meals: MealLog[]): { kcal: number; protein: number } {
  let kcal = 0;
  let protein = 0;
  for (const m of meals) {
    if (m.status === "eaten") {
      kcal += m.snapshot.kcal;
      protein += m.snapshot.protein;
    } else if (m.status === "changed" && m.actual) {
      kcal += m.actual.kcal;
      protein += m.actual.protein;
    }
  }
  return { kcal, protein };
}

/** A gym session is "done" when at least one set is checked. Other kinds use the explicit session flag. */
/** A day is a rest day if the user chose Rest, or it was planned as rest and nothing else was logged. */
export function isRestDay(input: Pick<DayInput, "kind" | "session">): boolean {
  if (input.session) return input.session.kind === "rest";
  return input.kind === "rest";
}

/** One rest day a week earns full training points. Any further rest day that week earns 0. */
export function trainingDone(input: Pick<DayInput, "kind" | "exercises" | "session" | "restAllowed">): boolean {
  if (isRestDay(input)) return input.restAllowed !== false;
  const s = input.session;
  if (s?.done) return true;
  if (input.kind === "gym") return input.exercises.some((e) => e.sets.some((sl) => sl.done));
  return false;
}

export function hasAnyData(input: DayInput): boolean {
  return (
    input.meals.length > 0 ||
    input.exercises.some((e) => e.sets.some((s) => s.done)) ||
    Boolean(input.session?.done) ||
    (input.day?.waterGlasses ?? 0) > 0 ||
    input.day?.sleepHours !== undefined ||
    (input.day?.focusMin ?? 0) > 0 ||
    Boolean(input.day?.note)
  );
}

export function scoreDay(input: DayInput, settings: Settings): ScoreParts {
  const hasData = hasAnyData(input);
  const t = totals(input.meals);

  const training = trainingDone(input) ? 30 : 0;

  const proteinFloor = settings.proteinTarget[0];
  const protein = proteinFloor > 0 ? clamp((t.protein / proteinFloor) * 30, 0, 30) : 30;

  const kcal = kcalPoints(t.kcal, settings.kcalTarget);

  const waterTarget = settings.waterGlassesTarget;
  const water = waterTarget > 0 ? clamp(((input.day?.waterGlasses ?? 0) / waterTarget) * 10, 0, 10) : 10;

  const sleepHours = input.day?.sleepHours;
  const sleep =
    sleepHours === undefined
      ? 0
      : settings.sleepTarget > 0
        ? clamp((sleepHours / settings.sleepTarget) * 10, 0, 10)
        : 10;

  const total = Math.round(training + protein + kcal + water + sleep);
  return { training, protein, kcal, water, sleep, total, hasData };
}

/** 20 points inside [low, high]. Below: linear to 0 at half of low. Above: linear to 0 at high + 500. */
export function kcalPoints(eaten: number, [low, high]: [number, number]): number {
  if (low <= 0) return 20;
  if (eaten >= low && eaten <= high) return 20;
  if (eaten < low) {
    const floor = low / 2;
    return clamp(((eaten - floor) / (low - floor)) * 20, 0, 20);
  }
  const over = eaten - high;
  return clamp((1 - over / 500) * 20, 0, 20);
}

export const STREAK_THRESHOLD = 70;

export type DayStatus = "good" | "low" | "none";

export interface StreakResult {
  current: number;
  best: number;
}

/**
 * Streaks. `days` is an ordered list (oldest first) of consecutive dates up to and including `todayStr`.
 * Rules: score >= 70 counts. "none" (no data) breaks the streak only if the day is in the past;
 * today with no data yet is neutral and does not break the current streak.
 */
export function computeStreaks(
  days: { date: string; status: DayStatus }[],
  todayStr: string,
): StreakResult {
  let best = 0;
  let run = 0;
  for (const d of days) {
    if (d.date > todayStr) break;
    if (d.status === "good") {
      run += 1;
      best = Math.max(best, run);
    } else if (d.status === "none" && d.date === todayStr) {
      // neutral
    } else {
      run = 0;
    }
  }
  return { current: run, best };
}

export function dayStatus(score: ScoreParts): DayStatus {
  if (!score.hasData) return "none";
  return score.total >= STREAK_THRESHOLD ? "good" : "low";
}

/** Epley estimated one-rep max. */
export function epley1RM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}
