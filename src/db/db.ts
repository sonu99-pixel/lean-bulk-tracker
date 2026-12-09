import Dexie, { type Table } from "dexie";
import type { BodyLog, DayLog, ExerciseLog, MealLog, PlanDay, RuleNote, SessionLog, Settings } from "../lib/types";
import { DEFAULT_SETTINGS } from "../lib/types";
import { SEED_MEAL_UPDATES, SEED_PLAN, SEED_RULES } from "../lib/seed";

export interface MetaRow { key: string; value: string }

export class TrackerDB extends Dexie {
  plan!: Table<PlanDay, number>;
  rules!: Table<RuleNote, string>;
  mealLogs!: Table<MealLog, number>;
  exerciseLogs!: Table<ExerciseLog, number>;
  sessionLogs!: Table<SessionLog, string>;
  dayLogs!: Table<DayLog, string>;
  bodyLogs!: Table<BodyLog, string>;
  settings!: Table<Settings, number>;
  meta!: Table<MetaRow, string>;

  constructor(name = "lean-bulk-tracker") {
    super(name);
    this.version(1).stores({
      plan: "weekday",
      rules: "id",
      mealLogs: "++id, date, [date+mealId]",
      exerciseLogs: "++id, date, exerciseId, [date+exerciseId]",
      sessionLogs: "date",
      dayLogs: "date",
      bodyLogs: "date",
      settings: "id",
      meta: "key",
    });
  }
}

export const db = new TrackerDB();

export async function ensureSeeded(database: TrackerDB = db): Promise<void> {
  await database.transaction("rw", database.plan, database.rules, database.settings, database.meta, async () => {
    const seeded = await database.meta.get("seeded");
    if (!seeded) {
      await database.plan.bulkPut(SEED_PLAN);
      await database.rules.bulkPut(SEED_RULES);
      if (!(await database.settings.get(1))) await database.settings.put(DEFAULT_SETTINGS);
      await database.meta.put({ key: "seeded", value: new Date().toISOString() });
    }
    // Rewrite seed meals the user has not edited (same wording as the old seed) to the current wording.
    const migKey = "plan-meals-v5";
    if (!(await database.meta.get(migKey))) {
      for (const day of await database.plan.toArray()) {
        let changed = false;
        const meals = day.meals.map((m) => {
          const u = SEED_MEAL_UPDATES.find((x) => x.id === m.id && x.from.includes(m.description) && JSON.stringify([x.to.description, x.to.kcal, x.to.protein, x.to.picks]) !== JSON.stringify([m.description, m.kcal, m.protein, m.picks]));
          if (!u) return m;
          changed = true;
          return { ...m, ...u.to };
        });
        if (changed) await database.plan.put({ ...day, meals, updatedAt: Date.now(), deleted: false });
      }
      await database.meta.put({ key: migKey, value: new Date().toISOString() });
    }
  });
}
