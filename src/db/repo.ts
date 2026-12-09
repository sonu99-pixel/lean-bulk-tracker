// Thin repository layer over Dexie so a sync backend could be added later.
import { db, type TrackerDB } from "./db";
import type {
  BodyLog, DayKind, DayLog, ExerciseLog, MealLog, MealStatus, PlanDay, PlanExercise, PlanMeal, RuleNote,
  SessionLog, SetLog, Settings,
} from "../lib/types";
import { DEFAULT_SETTINGS } from "../lib/types";
import { weekdayOf } from "../lib/dates";
import { SEED_RULES } from "../lib/seed";

type WriteListener = () => void;
let writeListener: WriteListener | null = null;
/** The sync layer registers here so it can schedule an upload after local writes. */
export function setWriteListener(fn: WriteListener | null) { writeListener = fn; }
const touched = () => { try { writeListener?.(); } catch { /* ignore */ } };
const stamp = <T extends object>(row: T): T & { updatedAt: number; deleted: false } => ({ ...row, updatedAt: Date.now(), deleted: false });
const live = <T extends { deleted?: boolean }>(rows: T[]) => rows.filter((r) => !r.deleted);

export function makeRepo(d: TrackerDB = db) {
  return {
    // ---- plan ----
    async getPlan(): Promise<PlanDay[]> {
      return live(await d.plan.toArray()).sort((a, b) => a.weekday - b.weekday);
    },
    async getPlanDay(date: string): Promise<PlanDay | undefined> {
      const row = await d.plan.get(weekdayOf(date));
      return row?.deleted ? undefined : row;
    },
    async savePlanDay(day: PlanDay) {
      await d.plan.put(stamp(day));
      touched();
    },
    async getRules(): Promise<RuleNote[]> {
      const order = SEED_RULES.map((r) => r.id);
      const idx = (id: string) => { const i = order.indexOf(id); return i === -1 ? 99 : i; };
      return live(await d.rules.toArray()).sort((a, b) => idx(a.id) - idx(b.id));
    },

    // ---- settings ----
    async getSettings(): Promise<Settings> {
      const stored = await d.settings.get(1);
      return stored ? { ...DEFAULT_SETTINGS, ...stored } : DEFAULT_SETTINGS;
    },
    async saveSettings(s: Settings) {
      await d.settings.put(stamp({ ...s, id: 1 }));
      touched();
    },

    // ---- meals ----
    async getMealLogs(date: string): Promise<MealLog[]> {
      return live(await d.mealLogs.where("date").equals(date).toArray());
    },
    async setMealStatus(date: string, meal: PlanMeal, status: MealStatus, actual?: MealLog["actual"]) {
      const existing = await d.mealLogs.where("[date+mealId]").equals([date, meal.id]).first();
      const snapshot = (existing && !existing.deleted ? existing.snapshot : undefined) ?? {
        name: meal.name, time: meal.time, description: meal.description, kcal: meal.kcal, protein: meal.protein,
      };
      const row: MealLog = {
        ...(existing?.id ? { id: existing.id } : {}),
        date, mealId: meal.id, status, snapshot,
        ...(status === "changed" ? { actual: actual ?? existing?.actual ?? { description: snapshot.description, kcal: snapshot.kcal, protein: snapshot.protein } } : {}),
      };
      await d.mealLogs.put(stamp(row));
      touched();
    },
    async clearMealStatus(date: string, mealId: string) {
      const existing = await d.mealLogs.where("[date+mealId]").equals([date, mealId]).first();
      if (existing) await d.mealLogs.put({ ...existing, deleted: true, updatedAt: Date.now() });
      touched();
    },

    // ---- exercises ----
    async getExerciseLogs(date: string): Promise<ExerciseLog[]> {
      return live(await d.exerciseLogs.where("date").equals(date).toArray());
    },
    async saveExerciseLog(date: string, exercise: PlanExercise, sets: SetLog[]) {
      const existing = await d.exerciseLogs.where("[date+exerciseId]").equals([date, exercise.id]).first();
      await d.exerciseLogs.put(stamp({
        ...(existing?.id ? { id: existing.id } : {}),
        date, exerciseId: exercise.id, name: existing?.name ?? exercise.name, sets,
      }));
      touched();
    },
    /** Most recent log of this exercise strictly before `date`. */
    async lastExerciseLog(exerciseId: string, before: string): Promise<ExerciseLog | undefined> {
      const all = live(await d.exerciseLogs.where("exerciseId").equals(exerciseId).toArray());
      return all.filter((e) => e.date < before).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    },
    async exerciseHistory(exerciseId: string): Promise<ExerciseLog[]> {
      const all = live(await d.exerciseLogs.where("exerciseId").equals(exerciseId).toArray());
      return all.sort((a, b) => (a.date < b.date ? -1 : 1));
    },
    async allExerciseIdsWithLogs(): Promise<{ exerciseId: string; name: string }[]> {
      const all = live(await d.exerciseLogs.toArray());
      const map = new Map<string, string>();
      for (const e of all) if (e.sets.some((s) => s.done)) map.set(e.exerciseId, e.name);
      return [...map].map(([exerciseId, name]) => ({ exerciseId, name }));
    },

    // ---- sessions ----
    async getSession(date: string): Promise<SessionLog | undefined> {
      const row = await d.sessionLogs.get(date);
      return row?.deleted ? undefined : row;
    },
    async setSession(date: string, kind: DayKind, done: boolean, extra: { durationMin?: number; muscles?: string[] } = {}) {
      const prev = await d.sessionLogs.get(date);
      const existing = prev?.deleted ? undefined : prev;
      await d.sessionLogs.put(stamp({
        date, kind, done,
        durationMin: extra.durationMin ?? existing?.durationMin,
        muscles: extra.muscles ?? (kind === "gym" ? existing?.muscles ?? [] : []),
      }));
      touched();
    },
    async clearSession(date: string) {
      const existing = await d.sessionLogs.get(date);
      if (existing) await d.sessionLogs.put({ ...existing, deleted: true, updatedAt: Date.now() });
      touched();
    },

    // ---- day ----
    async getDayLog(date: string): Promise<DayLog | undefined> {
      const row = await d.dayLogs.get(date);
      return row?.deleted ? undefined : row;
    },
    async updateDayLog(date: string, patch: Partial<Omit<DayLog, "date">>) {
      const prev = await d.dayLogs.get(date);
      const existing = prev && !prev.deleted ? prev : { date, waterGlasses: 0 };
      await d.dayLogs.put(stamp({ ...existing, ...patch, date }));
      touched();
    },

    // ---- body ----
    async getBodyLog(date: string): Promise<BodyLog | undefined> {
      const row = await d.bodyLogs.get(date);
      return row?.deleted ? undefined : row;
    },
    async updateBodyLog(date: string, patch: Partial<Omit<BodyLog, "date">>) {
      const prev = await d.bodyLogs.get(date);
      const existing = prev && !prev.deleted ? prev : { date };
      await d.bodyLogs.put(stamp({ ...existing, ...patch, date }));
      touched();
    },
    async allBodyLogs(): Promise<BodyLog[]> {
      return live(await d.bodyLogs.toArray()).sort((a, b) => (a.date < b.date ? -1 : 1));
    },

    // ---- bulk reads for progress ----
    async logsInRange(from: string, to: string) {
      const [meals, exercises, sessions, days] = await Promise.all([
        d.mealLogs.where("date").between(from, to, true, true).toArray(),
        d.exerciseLogs.where("date").between(from, to, true, true).toArray(),
        d.sessionLogs.where("date").between(from, to, true, true).toArray(),
        d.dayLogs.where("date").between(from, to, true, true).toArray(),
      ]);
      return { meals: live(meals), exercises: live(exercises), sessions: live(sessions), days: live(days) };
    },

    // ---- export / import / reset ----
    async exportAll() {
      const [plan, rules, mealLogs, exerciseLogs, sessionLogs, dayLogs, bodyLogs, settings] = await Promise.all([
        d.plan.toArray(), d.rules.toArray(), d.mealLogs.toArray(), d.exerciseLogs.toArray(),
        d.sessionLogs.toArray(), d.dayLogs.toArray(), d.bodyLogs.toArray(), d.settings.toArray(),
      ]);
      const bodyLogsSerial = await Promise.all(
        live(bodyLogs).map(async (b) => {
          const { photo, ...rest } = b;
          return photo ? { ...rest, photoDataUrl: await blobToDataUrl(photo) } : rest;
        }),
      );
      return {
        app: "lean-bulk-tracker", schema: 1, exportedAt: new Date().toISOString(),
        plan: live(plan), rules: live(rules), mealLogs: live(mealLogs), exerciseLogs: live(exerciseLogs),
        sessionLogs: live(sessionLogs), dayLogs: live(dayLogs), bodyLogs: bodyLogsSerial, settings,
      };
    },
    async importAll(data: unknown) {
      const j = data as Record<string, unknown>;
      if (!j || j.app !== "lean-bulk-tracker") throw new Error("This file is not a Lean-Bulk Tracker export.");
      const arr = <T,>(k: string): T[] => (Array.isArray(j[k]) ? (j[k] as T[]) : []);
      const bodyLogs: BodyLog[] = await Promise.all(
        arr<BodyLog & { photoDataUrl?: string }>("bodyLogs").map(async (b) => {
          const { photoDataUrl, ...rest } = b;
          return photoDataUrl ? { ...rest, photo: await dataUrlToBlob(photoDataUrl) } : rest;
        }),
      );
      await d.transaction("rw", d.tables, async () => {
        await Promise.all(d.tables.map((t) => t.clear()));
        await d.plan.bulkPut(arr<PlanDay>("plan"));
        await d.rules.bulkPut(arr<RuleNote>("rules"));
        await d.mealLogs.bulkPut(arr<MealLog>("mealLogs"));
        await d.exerciseLogs.bulkPut(arr<ExerciseLog>("exerciseLogs"));
        await d.sessionLogs.bulkPut(arr<SessionLog>("sessionLogs"));
        await d.dayLogs.bulkPut(arr<DayLog>("dayLogs"));
        await d.bodyLogs.bulkPut(bodyLogs);
        const settings = arr<Settings>("settings");
        await d.settings.put(settings[0] ? { ...DEFAULT_SETTINGS, ...settings[0], id: 1 } : DEFAULT_SETTINGS);
        await d.meta.put({ key: "seeded", value: new Date().toISOString() });
      });
      touched();
    },
    async resetAll() {
      await d.transaction("rw", d.tables, async () => {
        await Promise.all(d.tables.map((t) => t.clear()));
      });
    },
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}
async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob();
}

export const repo = makeRepo();
export type Repo = ReturnType<typeof makeRepo>;
