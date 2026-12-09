export type MealStatus = "eaten" | "changed" | "skipped";

/** Every stored record carries these so devices can merge: newest updatedAt wins; deleted rows stay as tombstones. */
export interface Synced {
  updatedAt?: number;   // ms since epoch
  deleted?: boolean;
}
export type DayKind = "gym" | "swim" | "rest" | "football";
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = Monday

export interface PlanMeal {
  id: string;
  time: string;
  name: string;
  description: string;
  kcal: number;
  protein: number;
  note?: string;
  // Food-chart quantities by food id; the kcal/protein above are derived from them when present.
  picks?: Record<string, number>;
}
export interface PlanExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
}
export interface PlanDay extends Synced {
  weekday: Weekday;
  tag: string;
  title: string;
  when: string;
  hint: string;
  kind: DayKind;
  meals: PlanMeal[];
  exercises: PlanExercise[];
}

export interface MealSnapshot {
  name: string;
  time: string;
  description: string;
  kcal: number;
  protein: number;
}
export interface MealLog extends Synced {
  id?: number;
  date: string;
  mealId: string;
  status: MealStatus;
  snapshot: MealSnapshot;
  // picks: food-chart quantities by food id, kept so the sheet can be reopened and adjusted.
  actual?: { description: string; kcal: number; protein: number; picks?: Record<string, number> };
}

export interface SetLog {
  weight: number;
  reps: number;
  done: boolean;
}
export interface ExerciseLog extends Synced {
  id?: number;
  date: string;
  exerciseId: string;
  name: string;
  sets: SetLog[];
}

export interface SessionLog extends Synced {
  date: string;
  kind: DayKind;          // what was actually done that day (may differ from the plan)
  done: boolean;
  durationMin?: number;
  muscles?: string[];     // gym only: muscle groups hit
}

export interface DayLog extends Synced {
  date: string;
  waterGlasses: number;
  sleepHours?: number;
  focusMin?: number;      // productive focus time that day, in minutes
  focusNote?: string;     // what the focus time went into
  note?: string;
}

export interface BodyLog extends Synced {
  date: string;
  weightKg?: number;
  waistCm?: number;
  photoNote?: string;
  photo?: Blob;
}

export interface Settings extends Synced {
  id?: number;
  kcalTarget: [number, number];
  proteinTarget: [number, number];
  waterGlassesTarget: number;
  sleepTarget: number;
  focusHoursTarget: number;   // weekly, Monday to Sunday
  units: "metric" | "imperial";
  theme: "system" | "light" | "dark";
}

export interface RuleNote extends Synced {
  id: string;
  title: string;
  body: string;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  kcalTarget: [2200, 2400],
  proteinTarget: [110, 130],
  waterGlassesTarget: 12,
  sleepTarget: 7,
  focusHoursTarget: 5,
  units: "metric",
  theme: "system",
};
