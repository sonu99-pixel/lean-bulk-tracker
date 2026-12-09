import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { repo } from "../db/repo";
import { useToday } from "../hooks/useToday";
import { weekdayOf, WEEKDAY_SHORT } from "../lib/dates";
import type { PlanDay, PlanExercise, PlanMeal } from "../lib/types";
import { Card, Field, kindTone, Segmented, Sheet } from "../components/ui";
import { describePicks, FOOD_GROUPS, FOODS, totalsFromPicks, type Picks } from "../lib/foods";
import { FoodPicker } from "../components/FoodPicker";

export default function Plan() {
  const todayStr = useToday();
  const plan = useLiveQuery(() => repo.getPlan(), []);
  const rules = useLiveQuery(() => repo.getRules(), []) ?? [];
  const [wd, setWd] = useState<number>(weekdayOf(todayStr));
  const day = plan?.find((p) => p.weekday === wd);
  const [editMeal, setEditMeal] = useState<PlanMeal | null | "new">(null);
  const [editEx, setEditEx] = useState<PlanExercise | null | "new">(null);
  const [editDay, setEditDay] = useState(false);

  if (!plan || !day) return <p className="text-muted">Loading…</p>;
  const kcal = day.meals.reduce((a, m) => a + m.kcal, 0);
  const protein = day.meals.reduce((a, m) => a + m.protein, 0);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-extrabold">Plan</h1>
        <p className="text-sm text-muted">Edits apply from today forward. Past days keep what they were logged with.</p>
      </header>

      <div role="tablist" aria-label="Weekday" className="grid grid-cols-7 gap-1">
        {plan.map((p) => (
          <button key={p.weekday} role="tab" aria-selected={p.weekday === wd} onClick={() => setWd(p.weekday)}
            className={`h-12 rounded-xl text-xs font-bold ${p.weekday === wd ? "bg-accent text-onAccent" : "bg-surface border border-line text-ink"}`}>
            {WEEKDAY_SHORT[p.weekday - 1]}
          </button>
        ))}
      </div>

      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className={`chip ${kindTone(day.kind)}`}>{day.tag}</span>
            <h2 className="text-xl font-extrabold mt-2">{day.title}</h2>
            <p className="text-sm text-muted">{day.when}</p>
            <p className="text-sm mt-2 italic text-muted">{day.hint}</p>
          </div>
          <button className="btn-ghost shrink-0" onClick={() => setEditDay(true)}>Edit</button>
        </div>
        <p className="mt-3 text-sm text-muted">Planned total · <span className="num text-ink">{kcal}</span> kcal · <span className="num text-ink">{protein}</span> g protein</p>
      </Card>

      <Card title="Meals" right={<button className="text-sm font-semibold text-accent tap px-2" onClick={() => setEditMeal("new")}>+ Add</button>}>
        <ul className="divide-y divide-line">
          {day.meals.map((m) => (
            <li key={m.id}>
              <button className="w-full text-left py-3 min-h-[44px]" onClick={() => setEditMeal(m)}>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-muted w-16 shrink-0">{m.time}</span>
                  <span className="font-bold">{m.name}</span>
                  <span className="ml-auto text-xs text-muted num font-semibold">{m.kcal} kcal · {m.protein} g</span>
                </div>
                <p className="text-sm text-muted mt-0.5 pl-[4.5rem]">{m.description}</p>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={day.kind === "gym" ? "Workout" : "Session"} right={<button className="text-sm font-semibold text-accent tap px-2" onClick={() => setEditEx("new")}>+ Add</button>}>
        <ul className="divide-y divide-line">
          {day.exercises.map((e) => (
            <li key={e.id}>
              <button className="w-full text-left py-3 min-h-[44px] flex items-baseline justify-between gap-2" onClick={() => setEditEx(e)}>
                <span className="font-semibold">{e.name}</span>
                <span className="text-sm text-muted num shrink-0">{e.sets} × {e.reps}</span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Rules">
        <ul className="divide-y divide-line">
          {rules.map((r) => (
            <li key={r.id}>
              <details className="group py-2">
                <summary className="cursor-pointer list-none font-semibold min-h-[44px] flex items-center justify-between">
                  {r.title}
                  <span className="text-muted group-open:rotate-180 transition-transform" aria-hidden>⌄</span>
                </summary>
                <p className="text-sm text-muted pb-2 leading-relaxed">{r.body}</p>
              </details>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Food chart">
        <p className="text-xs text-muted mb-2">Rough estimates per unit. Used when you mark a meal as changed.</p>
        {FOOD_GROUPS.map((g) => (
          <details key={g} className="group border-t border-line first:border-0">
            <summary className="cursor-pointer list-none font-semibold min-h-[44px] flex items-center justify-between">{g}<span className="text-muted group-open:rotate-180 transition-transform" aria-hidden>⌄</span></summary>
            <ul className="pb-2 text-sm">
              {FOODS.filter((f) => f.group === g).map((f) => (
                <li key={f.id} className="flex justify-between py-1"><span>{f.qtyLabel ? `${f.name}, per 100 g ${f.qtyLabel}` : f.unit === "100g" ? `${f.name}, 100 g` : `1 ${f.name}`}</span><span className="num text-muted">{f.kcal} kcal · {f.protein} g{f.base ? ` + ${f.base.kcal} once (${f.base.note})` : ""}</span></li>
              ))}
            </ul>
          </details>
        ))}
      </Card>

      <MealEditor day={day} meal={editMeal} onClose={() => setEditMeal(null)} />
      <ExerciseEditor day={day} exercise={editEx} onClose={() => setEditEx(null)} />
      <DayEditor day={day} open={editDay} onClose={() => setEditDay(false)} />
    </div>
  );
}

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}`;

function MealEditor({ day, meal, onClose }: { day: PlanDay; meal: PlanMeal | null | "new"; onClose: () => void }) {
  if (meal === null) return null;
  return <MealForm key={meal === "new" ? "new" : meal.id} day={day} meal={meal} onClose={onClose} />;
}
function MealForm({ day, meal, onClose }: { day: PlanDay; meal: PlanMeal | "new"; onClose: () => void }) {
  const open = true;
  const m: PlanMeal = meal !== "new" ? meal : { id: "", time: "", name: "", description: "", kcal: 0, protein: 0 };
  const [f, setF] = useState(m);
  const picks = f.picks ?? {};
  const hasPicks = Object.values(picks).some((q) => q > 0);
  const changePicks = (next: Picks) => {
    const t = totalsFromPicks(next);
    setF({ ...f, picks: next, description: describePicks(next), kcal: t.kcal, protein: t.protein });
  };
  const save = async () => {
    const row: PlanMeal = { ...f, id: f.id || newId(`${WEEKDAY_SHORT[day.weekday - 1].toLowerCase()}-meal`), kcal: Number(f.kcal) || 0, protein: Number(f.protein) || 0 };
    if (!hasPicks) delete row.picks;
    const meals = meal === "new" ? [...day.meals, row] : day.meals.map((x) => (x.id === row.id ? row : x));
    await repo.savePlanDay({ ...day, meals });
    onClose();
  };
  const remove = async () => {
    if (meal === "new") return onClose();
    if (!confirm(`Remove "${m.name}" from the ${WEEKDAY_SHORT[day.weekday - 1]} plan? Past logs keep it.`)) return;
    await repo.savePlanDay({ ...day, meals: day.meals.filter((x) => x.id !== m.id) });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={meal === "new" ? "New meal" : "Edit meal"}>
      <div className="space-y-3">
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <Field label="Time"><input className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} placeholder="8:00 am" /></Field>
          <Field label="Meal"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Breakfast" /></Field>
        </div>
        <FoodPicker picks={picks} onChange={changePicks} />
        <Field label="Description" hint={hasPicks ? "Filled from the picks above. You can still edit it." : "Or just type the meal and the numbers below."}><textarea className="input" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kcal"><input className="input num" inputMode="numeric" value={f.kcal} onChange={(e) => setF({ ...f, kcal: Number(e.target.value) })} /></Field>
          <Field label="Protein (g)"><input className="input num" inputMode="numeric" value={f.protein} onChange={(e) => setF({ ...f, protein: Number(e.target.value) })} /></Field>
        </div>
        <div className="flex gap-2">
          {meal !== "new" && <button className="btn-danger" onClick={remove}>Remove</button>}
          <button className="btn-primary flex-1" onClick={save} disabled={!f.name.trim()}>Save</button>
        </div>
      </div>
    </Sheet>
  );
}

function ExerciseEditor({ day, exercise, onClose }: { day: PlanDay; exercise: PlanExercise | null | "new"; onClose: () => void }) {
  if (exercise === null) return null;
  return <ExerciseForm key={exercise === "new" ? "new" : exercise.id} day={day} exercise={exercise} onClose={onClose} />;
}
function ExerciseForm({ day, exercise, onClose }: { day: PlanDay; exercise: PlanExercise | "new"; onClose: () => void }) {
  const open = true;
  const base: PlanExercise = exercise !== "new" ? exercise : { id: "", name: "", sets: 3, reps: "10" };
  const [f, setF] = useState(base);
  const save = async () => {
    const row: PlanExercise = { ...f, id: f.id || newId(`${WEEKDAY_SHORT[day.weekday - 1].toLowerCase()}-ex`), sets: Math.max(1, Number(f.sets) || 1) };
    const exercises = exercise === "new" ? [...day.exercises, row] : day.exercises.map((x) => (x.id === row.id ? row : x));
    await repo.savePlanDay({ ...day, exercises });
    onClose();
  };
  const remove = async () => {
    if (exercise === "new") return onClose();
    if (!confirm(`Remove "${base.name}"? Past logs keep it.`)) return;
    await repo.savePlanDay({ ...day, exercises: day.exercises.filter((x) => x.id !== base.id) });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={exercise === "new" ? "New exercise" : "Edit exercise"}>
      <div className="space-y-3">
        <Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sets"><input className="input num" inputMode="numeric" value={f.sets} onChange={(e) => setF({ ...f, sets: Number(e.target.value) })} /></Field>
          <Field label="Reps" hint='e.g. "8-12" or "40 sec"'><input className="input" value={f.reps} onChange={(e) => setF({ ...f, reps: e.target.value })} /></Field>
        </div>
        <div className="flex gap-2">
          {exercise !== "new" && <button className="btn-danger" onClick={remove}>Remove</button>}
          <button className="btn-primary flex-1" onClick={save} disabled={!f.name.trim()}>Save</button>
        </div>
      </div>
    </Sheet>
  );
}

function DayEditor({ day, open, onClose }: { day: PlanDay; open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <DayForm key={day.weekday} day={day} onClose={onClose} />;
}
function DayForm({ day, onClose }: { day: PlanDay; onClose: () => void }) {
  const open = true;
  const [f, setF] = useState(day);
  const save = async () => { await repo.savePlanDay(f); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title={`Edit ${WEEKDAY_SHORT[day.weekday - 1]}`}>
      <div className="space-y-3">
        <Field label="Day type">
          <Segmented label="Day type" value={f.kind} onChange={(kind) => setF({ ...f, kind })} options={[{ value: "gym", label: "Gym" }, { value: "swim", label: "Swim" }, { value: "rest", label: "Rest" }, { value: "football", label: "Football" }]} />
        </Field>
        <div className="grid grid-cols-[7rem_1fr] gap-3">
          <Field label="Tag"><input className="input" value={f.tag} onChange={(e) => setF({ ...f, tag: e.target.value })} /></Field>
          <Field label="Title"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        </div>
        <Field label="When"><input className="input" value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })} /></Field>
        <Field label="Hint"><textarea className="input" rows={2} value={f.hint} onChange={(e) => setF({ ...f, hint: e.target.value })} /></Field>
        <button className="btn-primary w-full" onClick={save}>Save</button>
      </div>
    </Sheet>
  );
}
