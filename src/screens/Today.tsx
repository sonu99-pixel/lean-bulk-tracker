import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { repo } from "../db/repo";
import { useSettings } from "../hooks/useSettings";
import { useToday } from "../hooks/useToday";
import { addDays, dayOfMonth, diffDays, fmtLong, isFuture, weekDays, weekStart, WEEKDAY_SHORT, weekdayOf } from "../lib/dates";
import { isRestDay, scoreDay, totals, trainingDone, type DayInput, type ScoreParts } from "../lib/scoring";
import { fmtMin, focusWeek } from "../lib/progress";
import type { DayKind, ExerciseLog, MealLog, MealStatus, PlanDay, PlanExercise, PlanMeal, SessionLog, SetLog, Settings } from "../lib/types";
import { describePicks, firstQty, FOOD_GROUPS, FOODS, totalsFromPicks, type Food, type Picks } from "../lib/foods";
import { MUSCLE_GROUPS } from "../lib/muscles";
import { Card, Check, Field, kindTone, ProgressBar, Segmented, Sheet, Stepper } from "../components/ui";
import { cmToDisplay, displayToCm, displayToKg, kgToDisplay, lengthLabel, weightLabel } from "../lib/units";

export default function Today() {
  const todayStr = useToday();
  const [date, setDate] = useState(todayStr);
  const future = isFuture(date, todayStr);
  const settings = useSettings();
  const [scoreOpen, setScoreOpen] = useState(false);

  const plan = useLiveQuery(() => repo.getPlanDay(date), [date]);
  const mealLogs = useLiveQuery(() => repo.getMealLogs(date), [date]) ?? [];
  const exerciseLogs = useLiveQuery(() => repo.getExerciseLogs(date), [date]) ?? [];
  const session = useLiveQuery(() => repo.getSession(date), [date]);
  const dayLog = useLiveQuery(() => repo.getDayLog(date), [date]);
  const body = useLiveQuery(() => repo.getBodyLog(date), [date]);
  const wkStart = weekStart(date);
  const weekLogs = useLiveQuery(() => repo.logsInRange(wkStart, addDays(wkStart, 6)), [wkStart]);
  const weekDayLogs = weekLogs?.days ?? [];
  const focus = focusWeek(weekDayLogs, settings.focusHoursTarget);
  const weekPlan = useLiveQuery(() => repo.getPlan(), []) ?? [];
  // Rest days already taken earlier this week (before the selected date).
  const restUsedBefore = weekDays(wkStart).filter((d) => d < date).filter((d) => {
    const pd = weekPlan.find((p) => p.weekday === weekdayOf(d));
    return pd ? isRestDay({ kind: pd.kind, session: weekLogs?.sessions.find((x) => x.date === d) }) : false;
  }).length;

  const t = totals(mealLogs);
  const plannedKcal = plan?.meals.reduce((a, m) => a + m.kcal, 0) ?? 0;
  const plannedProtein = plan?.meals.reduce((a, m) => a + m.protein, 0) ?? 0;

  const input: DayInput | null = plan
    ? { date, kind: plan.kind, plannedMealCount: plan.meals.length, meals: mealLogs, exercises: exerciseLogs, session, day: dayLog, restAllowed: restUsedBefore === 0 }
    : null;
  const score = input ? scoreDay(input, settings) : null;

  const week = weekDays(weekStart(date));
  const isMonday = weekdayOf(date) === 1;
  const daysSinceEpoch = diffDays("2024-01-01", weekStart(date));
  const biweekly = isMonday && Math.floor(daysSinceEpoch / 7) % 2 === 0;

  return (
    <div className="space-y-4">
      <header>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold leading-tight">{date === todayStr ? "Today" : fmtLong(date)}</h1>
            <p className="text-sm text-muted">{date === todayStr ? fmtLong(date) : date === addDays(todayStr, -1) ? "Yesterday" : future ? "Upcoming · plan preview" : ""}</p>
          </div>
          {plan && <span className={`chip mt-1 ${kindTone(plan.kind)}`}>{kindLabel(plan.kind)}{plan.kind === "gym" ? ` · ${plan.tag}` : ""}</span>}
        </div>
        <ol className="mt-3 grid grid-cols-7 gap-1" aria-label="This week">
          {week.map((d) => {
            const future = isFuture(d, todayStr);
            const active = d === date;
            return (
              <li key={d}>
                <button
                  onClick={() => setDate(d)}
                  aria-current={active ? "date" : undefined}
                  aria-label={`${WEEKDAY_SHORT[weekdayOf(d) - 1]} ${dayOfMonth(d)}${future ? ", plan preview" : ""}`}
                  className={`w-full h-14 rounded-xl flex flex-col items-center justify-center text-xs font-semibold transition-colors ${
                    active ? "bg-accent text-onAccent" : future ? "text-muted border border-dashed border-line" : "bg-surface text-ink border border-line"
                  }`}
                >
                  <span className="opacity-80">{WEEKDAY_SHORT[weekdayOf(d) - 1]}</span>
                  <span className="num text-base">{dayOfMonth(d)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </header>

      {!plan ? (
        <Card><p className="text-muted">Loading plan…</p></Card>
      ) : future ? (
        <FuturePreview plan={plan} />
      ) : (
        <>
          <Card>
            <div className="flex items-end justify-between">
              <div>
                <p className="label">Protein</p>
                <p className="num text-3xl">{Math.round(t.protein)} <span className="text-base font-semibold text-muted">/ {plannedProtein} g</span></p>
              </div>
              <div className="text-right">
                <p className="label">Kcal</p>
                <p className="num text-3xl">{Math.round(t.kcal)} <span className="text-base font-semibold text-muted">/ {plannedKcal}</span></p>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              <ProgressBar value={t.protein} max={settings.proteinTarget[0]} tone="success" label="Protein toward target" />
              <ProgressBar value={t.kcal} max={settings.kcalTarget[0]} label="Kcal toward target" />
            </div>
            {score && (
              <button className="mt-3 w-full text-sm text-muted flex justify-between items-center min-h-[44px]" onClick={() => setScoreOpen(true)} aria-label="Day score, tap for breakdown">
                <span>Day score <span className="text-accent font-semibold">· what is this?</span></span>
                <span className="num text-ink">{score.hasData || plan.kind === "rest" ? score.total : "–"}<span className="text-muted font-semibold"> / 100</span></span>
              </button>
            )}
          </Card>
          {score && <ScoreSheet open={scoreOpen} onClose={() => setScoreOpen(false)} score={score} settings={settings} planned={plan.meals.length} counted={mealLogs.filter((m) => m.status !== "skipped").length} protein={Math.round(t.protein)} kcal={Math.round(t.kcal)} water={dayLog?.waterGlasses ?? 0} sleep={dayLog?.sleepHours} />}

          <Card title="Meals">
            <p className="text-sm text-muted italic -mt-1 mb-2">{plan.hint}</p>
            <ul className="divide-y divide-line -mx-1">
              {plan.meals.map((m) => (
                <MealRow key={m.id} date={date} meal={m} log={mealLogs.find((l) => l.mealId === m.id)} />
              ))}
            </ul>
          </Card>

          <WorkoutCard date={date} plan={plan} logs={exerciseLogs} session={session} done={input ? trainingDone(input) : false} restUsedBefore={restUsedBefore} />

          <Card title="Daily numbers">
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-semibold">Water</p>
                <p className="text-xs text-muted">{(dayLog?.waterGlasses ?? 0) * 250 / 1000} L of {settings.waterGlassesTarget * 250 / 1000} L · 250 ml glasses</p>
              </div>
              <Stepper label="water glasses" value={dayLog?.waterGlasses ?? 0} max={30} onChange={(v) => repo.updateDayLog(date, { waterGlasses: v })} />
            </div>
            <div className="mt-2"><ProgressBar value={dayLog?.waterGlasses ?? 0} max={settings.waterGlassesTarget} label="Water toward target" /></div>
            <div className="flex items-center justify-between py-2 mt-3 border-t border-line">
              <div>
                <p className="font-semibold">Sleep</p>
                <p className="text-xs text-muted">Last night · target {settings.sleepTarget} h+</p>
              </div>
              <Stepper label="sleep hours" value={dayLog?.sleepHours ?? 0} max={14} step={0.5} format={(v) => (dayLog?.sleepHours === undefined ? "–" : `${v} h`)} onChange={(v) => repo.updateDayLog(date, { sleepHours: v })} />
            </div>
            <div className="flex items-center justify-between py-2 mt-3 border-t border-line">
              <div>
                <p className="font-semibold">Focus time</p>
                <p className="text-xs text-muted">Productive hour, usually evening · 15 min steps</p>
              </div>
              <Stepper label="focus minutes" value={dayLog?.focusMin ?? 0} max={720} step={15} format={(v) => (v ? fmtMin(v) : "–")} onChange={(v) => repo.updateDayLog(date, { focusMin: v })} />
            </div>
            <div className="mb-2">
              <label className="sr-only" htmlFor="focus-note">What did you work on</label>
              <input id="focus-note" className="input" placeholder="What did you work on?" defaultValue={dayLog?.focusNote ?? ""} key={`fn-${date}-${dayLog?.focusNote ?? ""}`} onBlur={(e) => { if (e.target.value !== (dayLog?.focusNote ?? "")) repo.updateDayLog(date, { focusNote: e.target.value }); }} />
            </div>
            <div className="mt-1">
              <ProgressBar value={focus.doneMin} max={focus.targetMin} tone={focus.full ? "success" : "accent"} label="Focus hours this week" />
              <p className="text-xs text-muted mt-1 flex justify-between">
                <span>This week (Mon to Sun): <span className="num text-ink">{fmtMin(focus.doneMin)}</span> of {settings.focusHoursTarget} h</span>
                <span className={focus.full ? "text-success font-semibold" : ""}>{focus.full ? "Full marks" : `${fmtMin(focus.leftMin)} left`}</span>
              </p>
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <Field label="Note">
                <input className="input" placeholder="How did the day go?" defaultValue={dayLog?.note ?? ""} key={date + (dayLog?.note ?? "")} onBlur={(e) => { if (e.target.value !== (dayLog?.note ?? "")) repo.updateDayLog(date, { note: e.target.value }); }} />
              </Field>
            </div>
          </Card>

          {isMonday && (
            <Card title="Weekly check">
              <WeighIn date={date} weightKg={body?.weightKg} />
              {biweekly && <Waist date={date} waistCm={body?.waistCm} photoNote={body?.photoNote} />}
              <Link to="/review" className="btn-ghost w-full mt-3">Open weekly review</Link>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function MealRow({ date, meal, log }: { date: string; meal: PlanMeal; log?: MealLog }) {
  const [open, setOpen] = useState(false);
  const status = log?.status;
  const display = status === "changed" && log?.actual ? log.actual : log?.snapshot ?? meal;
  const set = (s: MealStatus) => (status === s && s !== "changed" ? repo.clearMealStatus(date, meal.id) : repo.setMealStatus(date, meal, s));
  return (
    <li className="py-3 px-1">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-semibold text-muted w-16 shrink-0">{(log?.snapshot ?? meal).time}</span>
            <span className={`font-bold ${status === "skipped" ? "line-through text-muted" : ""}`}>{(log?.snapshot ?? meal).name}</span>
            {status === "changed" && <span className="chip bg-warnSoft text-warn">changed</span>}
          </div>
          <p className={`text-sm mt-0.5 ${status === "skipped" ? "text-muted/70" : "text-muted"}`}>{display.description}</p>
          <p className="text-xs text-muted mt-1 num font-semibold">{display.kcal} kcal · {display.protein} g protein</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-2" role="group" aria-label={`${meal.name} status`}>
        <button onClick={() => set("eaten")} aria-pressed={status === "eaten"} className={`tap text-sm font-semibold ${status === "eaten" ? "bg-success text-onAccent" : "bg-surface2 text-ink"}`}>Eaten</button>
        <button onClick={() => setOpen(true)} aria-pressed={status === "changed"} className={`tap text-sm font-semibold ${status === "changed" ? "bg-warn text-onAccent" : "bg-surface2 text-ink"}`}>Changed</button>
        <button onClick={() => set("skipped")} aria-pressed={status === "skipped"} className={`tap text-sm font-semibold ${status === "skipped" ? "bg-ink text-bg" : "bg-surface2 text-ink"}`}>Skipped</button>
      </div>
      <ChangedSheet open={open} onClose={() => setOpen(false)} date={date} meal={meal} log={log} />
    </li>
  );
}

function ChangedSheet({ open, onClose, date, meal, log }: { open: boolean; onClose: () => void; date: string; meal: PlanMeal; log?: MealLog }) {
  if (!open) return null;
  return <ChangedForm key={`${date}-${meal.id}`} onClose={onClose} date={date} meal={meal} log={log} />;
}

function ChangedForm({ onClose, date, meal, log }: { onClose: () => void; date: string; meal: PlanMeal; log?: MealLog }) {
  const init = log?.actual ?? { description: meal.description, kcal: meal.kcal, protein: meal.protein };
  const [picks, setPicks] = useState<Picks>(log?.actual?.picks ?? {});
  const [desc, setDesc] = useState(init.description);
  const [kcal, setKcal] = useState(String(init.kcal));
  const [protein, setProtein] = useState(String(init.protein));
  const [group, setGroup] = useState<Food["group"]>(() => {
    const firstId = Object.keys(log?.actual?.picks ?? {})[0];
    return FOODS.find((f) => f.id === firstId)?.group ?? "Staples";
  });
  const hasPicks = Object.values(picks).some((q) => q > 0);

  const changePick = (f: Food, delta: number) => {
    const cur = picks[f.id] ?? 0;
    const next = { ...picks, [f.id]: cur === 0 && delta > 0 ? firstQty(f) : Math.max(0, Math.round((cur + delta) * 2) / 2) };
    if (!next[f.id]) delete next[f.id];
    setPicks(next);
    const t = totalsFromPicks(next);
    setKcal(String(t.kcal));
    setProtein(String(t.protein));
    setDesc(describePicks(next));
  };
  const save = async () => {
    await repo.setMealStatus(date, meal, "changed", { description: desc.trim() || meal.description, kcal: Number(kcal) || 0, protein: Number(protein) || 0, ...(hasPicks ? { picks } : {}) });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={`What did you eat for ${meal.name.toLowerCase()}?`}>
      <div className="space-y-3">
        <div>
          <p className="label">Pick from the food chart</p>
          <div className="flex gap-1 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
            {FOOD_GROUPS.map((g) => (
              <button key={g} onClick={() => setGroup(g)} className={`chip whitespace-nowrap min-h-[36px] ${group === g ? "bg-accent text-onAccent" : "bg-surface2 text-muted"}`}>{g}</button>
            ))}
          </div>
          <ul className="divide-y divide-line rounded-xl border border-line max-h-[45vh] overflow-y-auto">
            {FOODS.filter((f) => f.group === group).map((f) => {
              const q = picks[f.id] ?? 0;
              return (
                <li key={f.id} className="flex items-center justify-between gap-2 px-3 py-1.5">
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${q ? "text-ink" : ""}`}>{f.qtyLabel ? f.name : f.unit === "100g" ? `${f.name} (100 g)` : f.name}</p>
                    <p className="text-[11px] text-muted num">{f.qtyLabel ? `per 100 g ${f.qtyLabel}: ` : ""}{f.kcal} kcal · {f.protein} g{f.base ? ` + ${f.base.kcal} kcal once (${f.base.note})` : ""}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button className="tap h-9 w-9 min-h-0 min-w-0 bg-surface2 font-bold" aria-label={`Less ${f.name}`} onClick={() => changePick(f, -f.step)} disabled={!q}>−</button>
                    <span className="num text-sm w-12 text-center">{q ? (f.unit === "100g" ? `${Math.round(q * 100)} g` : q) : "–"}</span>
                    <button className="tap h-9 w-9 min-h-0 min-w-0 bg-accent text-onAccent font-bold" aria-label={`More ${f.name}`} onClick={() => changePick(f, f.step)}>+</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <Field label="Description" hint={hasPicks ? "Filled from your picks. You can still edit it." : "Or just type what you ate and the numbers below."}>
          <input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kcal"><input className="input num" inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} /></Field>
          <Field label="Protein (g)"><input className="input num" inputMode="numeric" value={protein} onChange={(e) => setProtein(e.target.value)} /></Field>
        </div>
        <p className="text-xs text-muted">Planned: {meal.kcal} kcal · {meal.protein} g</p>
        <button className="btn-primary w-full" onClick={save}>Save</button>
      </div>
    </Sheet>
  );
}

const KIND_OPTIONS: { value: DayKind; label: string }[] = [
  { value: "gym", label: "Gym" }, { value: "swim", label: "Swim" }, { value: "football", label: "Football" }, { value: "rest", label: "Rest" },
];

function WorkoutCard({ date, plan, logs, session, done, restUsedBefore }: { date: string; plan: PlanDay; logs: ExerciseLog[]; session?: SessionLog; done: boolean; restUsedBefore: number }) {
  const kind: DayKind = session?.kind ?? plan.kind;
  const muscles = session?.muscles ?? [];
  const defaultDur = kind === "football" ? 90 : kind === "swim" ? 35 : kind === "gym" ? 60 : 30;
  const [dur, setDur] = useState(session?.durationMin ?? defaultDur);
  useEffect(() => { setDur(session?.durationMin ?? defaultDur); }, [session?.durationMin, defaultDur]);
  const sessionDone = Boolean(session?.done);
  const setKind = (k: DayKind) => (k === kind ? undefined : repo.setSession(date, k, k === "rest", { muscles: [] }));
  const toggleMuscle = (m: string) => {
    const next = muscles.includes(m) ? muscles.filter((x) => x !== m) : [...muscles, m];
    repo.setSession(date, "gym", true, { muscles: next, durationMin: dur });
  };
  const toggleDone = () => (sessionDone ? repo.clearSession(date) : repo.setSession(date, kind, true, { durationMin: dur, muscles }));
  const restBlocked = kind === "rest" && restUsedBefore > 0;

  return (
    <Card title="Training" right={<span className={`chip ${done ? "bg-successSoft text-success" : "bg-surface2 text-muted"}`}>{done ? "Done" : `Planned: ${plan.tag}`}</span>}>
      <Segmented label="What did you do today" value={kind} onChange={setKind} options={KIND_OPTIONS} />

      {kind === "gym" && (
        <div className="mt-3">
          <p className="label">Muscles hit · tap all that apply</p>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_GROUPS.map((m) => {
              const on = muscles.includes(m);
              return (
                <button key={m} aria-pressed={on} onClick={() => toggleMuscle(m)} className={`tap px-4 text-sm font-semibold ${on ? "bg-accent text-onAccent" : "bg-surface2 text-ink"}`}>{m}</button>
              );
            })}
          </div>
        </div>
      )}

      {kind === "rest" ? (
        <p className={`text-sm mt-3 font-semibold ${restBlocked ? "text-muted" : "text-success"}`}>
          {restBlocked
            ? "You already took this week's rest day, so no training points today. One rest day a week earns the points."
            : plan.kind === "rest" ? "Rest day. Training points are yours automatically." : `Rest instead of ${plan.title.toLowerCase()}. This counts as your one rest day this week.`}
        </p>
      ) : (
        <div className="flex items-center justify-between gap-3 mt-3">
          <div>
            <p className="text-xs text-muted">Duration (optional)</p>
            <Stepper label="duration minutes" value={dur} min={5} max={240} step={5} format={(v) => `${v} m`} onChange={(v) => { setDur(v); if (sessionDone) repo.setSession(date, kind, true, { durationMin: v, muscles }); }} />
          </div>
          <button className={sessionDone ? "btn-ghost" : "btn-primary"} onClick={toggleDone}>{sessionDone ? "Undo" : "Mark done"}</button>
        </div>
      )}

      {plan.kind === "gym" && kind === "gym" && (
        <details className="mt-4 border-t border-line pt-3">
          <summary className="cursor-pointer list-none min-h-[44px] flex items-center justify-between text-sm font-semibold text-muted">
            <span>Planned: {plan.title} · log sets (optional)</span><span aria-hidden>⌄</span>
          </summary>
          <ul className="space-y-4 mt-2">
            {plan.exercises.map((ex) => (
              <ExerciseRow key={ex.id} date={date} exercise={ex} log={logs.find((l) => l.exerciseId === ex.id)} />
            ))}
          </ul>
        </details>
      )}
      {plan.kind !== "gym" && kind === plan.kind && (
        <ul className="text-xs text-muted mt-3 space-y-0.5">
          {plan.exercises.map((e) => <li key={e.id}>• {e.name} · {e.reps}</li>)}
        </ul>
      )}
    </Card>
  );
}

function ExerciseRow({ date, exercise, log }: { date: string; exercise: PlanExercise; log?: ExerciseLog }) {
  const last = useLiveQuery(() => repo.lastExerciseLog(exercise.id, date), [exercise.id, date]);
  const sets: SetLog[] = useMemo(() => {
    if (log) return log.sets;
    const src = last?.sets;
    return Array.from({ length: exercise.sets }, (_, i) => ({ weight: src?.[i]?.weight ?? src?.[src.length - 1]?.weight ?? 0, reps: src?.[i]?.reps ?? src?.[src.length - 1]?.reps ?? parseReps(exercise.reps), done: false }));
  }, [log, last, exercise]);
  const save = (next: SetLog[]) => repo.saveExerciseLog(date, exercise, next);
  const update = (i: number, patch: Partial<SetLog>) => save(sets.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const doneCount = sets.filter((s) => s.done).length;
  return (
    <li>
      <div className="flex items-baseline justify-between">
        <p className="font-semibold">{exercise.name}</p>
        <p className="text-xs text-muted">{exercise.sets} × {exercise.reps}{last ? ` · last ${last.sets.filter((s) => s.done).map((s) => `${s.weight}×${s.reps}`).join(", ") || "–"}` : ""}</p>
      </div>
      <ul className="mt-2 space-y-1.5">
        {sets.map((s, i) => (
          <li key={i} className="grid grid-cols-[2rem_1fr_1fr_auto] items-center gap-2">
            <span className="text-xs text-muted num">{i + 1}</span>
            <label className="sr-only" htmlFor={`${exercise.id}-${i}-w`}>Weight set {i + 1}</label>
            <div className="relative">
              <input id={`${exercise.id}-${i}-w`} className="input num pr-8" inputMode="decimal" value={s.weight || ""} placeholder="0" onChange={(e) => update(i, { weight: Number(e.target.value) || 0 })} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">kg</span>
            </div>
            <label className="sr-only" htmlFor={`${exercise.id}-${i}-r`}>Reps set {i + 1}</label>
            <div className="relative">
              <input id={`${exercise.id}-${i}-r`} className="input num pr-10" inputMode="numeric" value={s.reps || ""} placeholder="0" onChange={(e) => update(i, { reps: Number(e.target.value) || 0 })} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">reps</span>
            </div>
            <button className="tap" aria-pressed={s.done} aria-label={`Set ${i + 1} done`} onClick={() => update(i, { done: !s.done })}><Check checked={s.done} /></button>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between mt-2">
        <button className="text-sm font-semibold text-accent tap px-2" onClick={() => save([...sets, { ...sets[sets.length - 1], done: false }])}>+ Add set</button>
        <span className="text-xs text-muted num">{doneCount} / {sets.length} done</span>
      </div>
    </li>
  );
}
function parseReps(r: string): number {
  const m = r.match(/\d+/);
  return m ? Number(m[0]) : 10;
}

function WeighIn({ date, weightKg }: { date: string; weightKg?: number }) {
  const { units } = useSettings();
  const [v, setV] = useState(weightKg !== undefined ? String(kgToDisplay(weightKg, units)) : "");
  useEffect(() => setV(weightKg !== undefined ? String(kgToDisplay(weightKg, units)) : ""), [weightKg, units]);
  return (
    <div className="flex items-end gap-3">
      <Field label={`Weigh-in (${weightLabel(units)})`} hint="Same morning each week, before eating.">
        <input className="input num" inputMode="decimal" placeholder="67.0" value={v} onChange={(e) => setV(e.target.value)} />
      </Field>
      <button className="btn-primary" onClick={() => { const n = Number(v); if (n > 0) repo.updateBodyLog(date, { weightKg: Math.round(displayToKg(n, units) * 100) / 100 }); }}>Save</button>
    </div>
  );
}

function Waist({ date, waistCm, photoNote }: { date: string; waistCm?: number; photoNote?: string }) {
  const { units } = useSettings();
  const [v, setV] = useState(waistCm !== undefined ? String(cmToDisplay(waistCm, units)) : "");
  useEffect(() => setV(waistCm !== undefined ? String(cmToDisplay(waistCm, units)) : ""), [waistCm, units]);
  const [note, setNote] = useState(photoNote ?? "");
  useEffect(() => setNote(photoNote ?? ""), [photoNote]);
  const onPhoto = async (f?: File) => { if (f) await repo.updateBodyLog(date, { photo: f }); };
  return (
    <div className="mt-4 pt-4 border-t border-line space-y-3">
      <p className="text-sm font-semibold">Every 2 weeks: waist and mirror photo</p>
      <div className="flex items-end gap-3">
        <Field label={`Waist (${lengthLabel(units)})`} hint="At the navel, relaxed."><input className="input num" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></Field>
        <button className="btn-primary" onClick={() => { const n = Number(v); if (n > 0) repo.updateBodyLog(date, { waistCm: Math.round(displayToCm(n, units) * 10) / 10 }); }}>Save</button>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
        <Field label="Photo note"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (photoNote ?? "") && repo.updateBodyLog(date, { photoNote: note })} placeholder="How does the mirror look?" /></Field>
        <label className="btn-ghost cursor-pointer">
          Add photo
          <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
        </label>
      </div>
    </div>
  );
}

function kindLabel(kind: DayKind) {
  return kind === "gym" ? "Gym" : kind === "swim" ? "Swim" : kind === "football" ? "Football" : "Rest";
}

function ScoreSheet({ open, onClose, score, settings, planned, counted, protein, kcal, water, sleep }: { open: boolean; onClose: () => void; score: ScoreParts; settings: Settings; planned: number; counted: number; protein: number; kcal: number; water: number; sleep?: number }) {
  const rows = [
    { name: "Training", pts: score.training, max: 30, rule: "Session marked done. One rest day a week earns 30; further rest days earn 0." },
    { name: "Protein", pts: score.protein, max: 30, rule: `${protein} g today. 0 g gives 0, ${settings.proteinTarget[0]} g or more gives 30.` },
    { name: "Calories", pts: score.kcal, max: 20, rule: `${kcal} kcal today. Full points between ${settings.kcalTarget[0]} and ${settings.kcalTarget[1]}, tapering below and above. ${counted} of ${planned} meals logged.` },
    { name: "Water", pts: score.water, max: 10, rule: `${water} of ${settings.waterGlassesTarget} glasses.` },
    { name: "Sleep", pts: score.sleep, max: 10, rule: `${sleep === undefined ? "Not logged yet" : `${sleep} h`}. 10 at ${settings.sleepTarget} h or more, linear below.` },
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Day score">
      <p className="text-sm text-muted mb-3">A 0 to 100 score for the day: did you train, and did protein, calories, water and sleep land where they should. Recomputed from your logs, never stored. 70 or more counts toward your streak.</p>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.name} className="py-2 flex items-start justify-between gap-3">
            <div><p className="font-semibold">{r.name}</p><p className="text-xs text-muted">{r.rule}</p></div>
            <p className="num text-lg shrink-0">{Math.round(r.pts)}<span className="text-xs text-muted font-semibold"> / {r.max}</span></p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-right num text-xl">{score.total}<span className="text-sm text-muted font-semibold"> / 100</span></p>
    </Sheet>
  );
}

function FuturePreview({ plan }: { plan: PlanDay }) {
  const kcal = plan.meals.reduce((a, m) => a + m.kcal, 0);
  const protein = plan.meals.reduce((a, m) => a + m.protein, 0);
  return (
    <>
      <Card>
        <p className="text-sm text-muted">Logging opens on the day. Here is what is planned.</p>
        <p className="mt-2 text-sm">Planned · <span className="num">{kcal}</span> kcal · <span className="num">{protein}</span> g protein</p>
      </Card>
      <Card title="Meals">
        <p className="text-sm text-muted italic -mt-1 mb-2">{plan.hint}</p>
        <ul className="divide-y divide-line">
          {plan.meals.map((m) => (
            <li key={m.id} className="py-3">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-semibold text-muted w-16 shrink-0">{m.time}</span>
                <span className="font-bold">{m.name}</span>
                <span className="ml-auto text-xs text-muted num font-semibold">{m.kcal} kcal · {m.protein} g</span>
              </div>
              <p className="text-sm text-muted mt-0.5 pl-[4.5rem]">{m.description}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Training" right={<span className={`chip ${kindTone(plan.kind)}`}>{kindLabel(plan.kind)}</span>}>
        <p className="font-bold">{plan.title}</p>
        <p className="text-xs text-muted mb-2">{plan.when}</p>
        <ul className="text-sm space-y-1">
          {plan.exercises.map((e) => <li key={e.id} className="flex justify-between"><span>{e.name}</span><span className="text-muted num">{e.sets} × {e.reps}</span></li>)}
        </ul>
      </Card>
    </>
  );
}
