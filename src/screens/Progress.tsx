import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { repo } from "../db/repo";
import { useSettings } from "../hooks/useSettings";
import { useToday } from "../hooks/useToday";
import { addDays, dayOfMonth, fmtRange, fmtShort, monthShort, weekStart, weekdayOf, WEEKDAY_SHORT } from "../lib/dates";
import { fmtMin, lastNWeekStarts, streaksFrom, summarizeRange, summarizeWeek, type DaySummary } from "../lib/progress";
import { epley1RM } from "../lib/scoring";
import { trendLine } from "../lib/review";
import { Card, Empty } from "../components/ui";
import { cmToDisplay, kgToDisplay, lengthLabel, weightLabel } from "../lib/units";

const CSS = (v: string) => `var(${v})`;

export default function Progress() {
  const todayStr = useToday();
  const settings = useSettings();
  const plan = useLiveQuery(() => repo.getPlan(), []);
  const from = addDays(weekStart(todayStr), -7 * 11);
  const summaries = useLiveQuery(
    () => (plan ? summarizeRange(repo, plan, settings, from, todayStr) : Promise.resolve(undefined)),
    [plan, settings, from, todayStr],
  );
  const bodyLogs = useLiveQuery(() => repo.allBodyLogs(), []) ?? [];

  if (!summaries) return <p className="text-muted">Loading…</p>;
  const streaks = streaksFrom(summaries, todayStr);

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between">
        <h1 className="text-2xl font-extrabold">Progress</h1>
        <Link to="/review" className="text-sm font-semibold text-accent tap px-2">Weekly review →</Link>
      </header>

      <Card title="Streak">
        <div className="grid grid-cols-2 gap-3">
          <div><p className="num text-4xl">{streaks.current}</p><p className="text-xs text-muted">current · days scoring 70+</p></div>
          <div><p className="num text-4xl">{streaks.best}</p><p className="text-xs text-muted">best in 12 weeks</p></div>
        </div>
      </Card>

      <Card title="Consistency · last 12 weeks">
        <Heatmap summaries={summaries} todayStr={todayStr} />
      </Card>

      <Card title="Weekly summaries">
        <WeeklyCards summaries={summaries} todayStr={todayStr} focusTarget={settings.focusHoursTarget} />
      </Card>

      <Card title={`Weight (${weightLabel(settings.units)})`}>
        <WeightChart logs={bodyLogs} units={settings.units} />
      </Card>

      <Card title={`Waist (${lengthLabel(settings.units)})`}>
        <WaistChart logs={bodyLogs} units={settings.units} />
      </Card>

      <Card title="Strength">
        <StrengthChart />
      </Card>

      <Card title="Protein · last 8 weeks">
        <ProteinChart summaries={summaries.slice(-56)} band={settings.proteinTarget} />
      </Card>
    </div>
  );
}

function heatColor(s: DaySummary, todayStr: string): string {
  if (s.date > todayStr) return "transparent";
  if (s.status === "none") return CSS("--heat-0");
  const v = s.score.total;
  if (v >= 90) return CSS("--success");
  if (v >= 70) return "color-mix(in srgb, var(--success) 70%, var(--surface))";
  if (v >= 40) return "color-mix(in srgb, var(--success) 40%, var(--surface))";
  return "color-mix(in srgb, var(--success) 20%, var(--surface))";
}

function Heatmap({ summaries, todayStr }: { summaries: DaySummary[]; todayStr: string }) {
  const weeks: DaySummary[][] = [];
  for (let i = 0; i < summaries.length; i += 7) weeks.push(summaries.slice(i, i + 7));
  return (
    <div>
      <div className="grid grid-cols-[2rem_1fr] gap-2">
        <div className="grid grid-rows-7 gap-1 text-[10px] text-muted">
          {WEEKDAY_SHORT.map((d) => <span key={d} className="h-4 leading-4">{d}</span>)}
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }} role="img" aria-label="Daily score heatmap for the last 12 weeks">
          {weeks.map((w, wi) => (
            <div key={wi} className="grid grid-rows-7 gap-1">
              {w.map((s) => (
                <div
                  key={s.date}
                  title={`${fmtShort(s.date)}: ${s.status === "none" ? "no data" : `${s.score.total}`}`}
                  className={`h-4 rounded-[4px] ${s.date === todayStr ? "ring-2 ring-accent" : ""}`}
                  style={{ background: heatColor(s, todayStr) }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[2rem_1fr] gap-2 mt-1">
        <span />
        <div className="grid text-[10px] text-muted" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
          {weeks.map((w, i) => <span key={i}>{dayOfMonth(w[0].date) <= 7 || i === 0 ? monthShort(w[0].date) : ""}</span>)}
        </div>
      </div>
      <div className="flex items-center gap-2 mt-3 text-[10px] text-muted">
        <span>No data</span><span className="h-3 w-3 rounded-sm" style={{ background: CSS("--heat-0") }} />
        <span className="h-3 w-3 rounded-sm" style={{ background: "color-mix(in srgb, var(--success) 20%, var(--surface))" }} />
        <span className="h-3 w-3 rounded-sm" style={{ background: "color-mix(in srgb, var(--success) 40%, var(--surface))" }} />
        <span className="h-3 w-3 rounded-sm" style={{ background: "color-mix(in srgb, var(--success) 70%, var(--surface))" }} />
        <span className="h-3 w-3 rounded-sm" style={{ background: CSS("--success") }} /><span>90+</span>
      </div>
    </div>
  );
}

function WeeklyCards({ summaries, todayStr, focusTarget }: { summaries: DaySummary[]; todayStr: string; focusTarget: number }) {
  const weeks = lastNWeekStarts(todayStr, 8).reverse().map((s) => summarizeWeek(summaries, s, todayStr));
  if (weeks.every((w) => w.daysWithData === 0)) return <Empty>No logs yet. Your first week shows up here once you log a day.</Empty>;
  return (
    <ul className="space-y-2">
      {weeks.map((w) => (
        <li key={w.start} className="rounded-xl bg-surface2 p-3">
          <div className="flex justify-between items-baseline">
            <p className="text-sm font-bold">{fmtRange(w.start)}</p>
            <p className="num text-lg">{w.daysWithData ? Math.round(w.avgScore) : "–"}<span className="text-xs text-muted font-semibold"> avg</span></p>
          </div>
          {w.daysWithData === 0 ? (
            <p className="text-xs text-muted mt-1">No data</p>
          ) : (
            <div className="grid grid-cols-4 gap-2 mt-2 text-center">
              <Stat label="protein avg" value={`${Math.round(w.avgProtein)} g`} />
              <Stat label="workouts" value={`${w.workoutsDone} / ${w.workoutsPlanned}`} />
              <Stat label="meals eaten" value={`${w.mealsEatenPct}%`} />
              <Stat label={`focus / ${focusTarget} h`} value={fmtMin(w.focusMin)} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div><p className="num text-base">{value}</p><p className="text-[10px] text-muted">{label}</p></div>;
}

function ChartTip({ active, payload, label, unit }: { active?: boolean; payload?: { name: string; value: number; color?: string }[]; label?: string; unit?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-surface border border-line px-2 py-1 text-xs shadow">
      <p className="font-semibold">{label}</p>
      {payload.map((p) => <p key={p.name} className="num font-semibold" style={{ color: p.color }}>{p.name}: {p.value}{unit ? ` ${unit}` : ""}</p>)}
    </div>
  );
}

function WeightChart({ logs, units }: { logs: { date: string; weightKg?: number }[]; units: "metric" | "imperial" }) {
  const pts = logs.filter((l) => l.weightKg !== undefined).map((l, i) => ({ i, date: l.date, label: fmtShort(l.date), w: kgToDisplay(l.weightKg!, units) }));
  if (pts.length === 0) return <Empty>No weigh-ins yet. Add one on Monday morning.</Empty>;
  const trend = trendLine(pts.map((p) => ({ x: p.i, y: p.w })), 4);
  const data = pts.map((p) => ({ ...p, trend: trend.find((t) => t.x === p.i)?.y }));
  const first = pts[0];
  // target band: +0.25 to +0.5 kg per month from the first weigh-in
  const monthsSpan = Math.max(1, (new Date(pts[pts.length - 1].date).getTime() - new Date(first.date).getTime()) / (30 * 86_400_000));
  const perMonth = units === "metric" ? 1 : 1 / 0.45359237;
  const bandLow = first.w + 0.25 * perMonth * monthsSpan;
  const bandHigh = first.w + 0.5 * perMonth * monthsSpan;
  const min = Math.min(...pts.map((p) => p.w), first.w) - 1;
  const max = Math.max(...pts.map((p) => p.w), bandHigh) + 1;
  return (
    <div>
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke={CSS("--line")} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} />
          <YAxis domain={[Math.floor(min), Math.ceil(max)]} tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} />
          <Tooltip content={<ChartTip unit={weightLabel(units)} />} />
          {pts.length > 1 && <ReferenceArea y1={first.w} y2={bandHigh} fill={CSS("--success")} fillOpacity={0.12} />}
          {pts.length > 1 && <ReferenceArea y1={first.w + (bandLow - first.w)} y2={bandHigh} fill={CSS("--success")} fillOpacity={0.1} />}
          <Line type="monotone" dataKey="w" name="Weight" stroke={CSS("--accent")} strokeWidth={2.5} dot={{ r: 4, fill: CSS("--accent") }} isAnimationActive={false} />
          <Line type="linear" dataKey="trend" name="4-wk trend" stroke={CSS("--success")} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} connectNulls />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="text-[10px] text-muted mt-1">Shaded band: target gain pace of 0.25 to 0.5 kg a month from your first weigh-in. Dashed: 4-week trend.</p>
    </div>
  );
}

function WaistChart({ logs, units }: { logs: { date: string; waistCm?: number }[]; units: "metric" | "imperial" }) {
  const pts = logs.filter((l) => l.waistCm !== undefined).map((l) => ({ label: fmtShort(l.date), v: cmToDisplay(l.waistCm!, units) }));
  if (pts.length === 0) return <Empty>No waist readings yet. Measure every 2 weeks on Monday.</Empty>;
  const min = Math.min(...pts.map((p) => p.v)) - 2;
  const max = Math.max(...pts.map((p) => p.v)) + 2;
  return (
    <ResponsiveContainer width="100%" height={180}>
      <ComposedChart data={pts} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={CSS("--line")} vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} />
        <YAxis domain={[Math.floor(min), Math.ceil(max)]} tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} />
        <Tooltip content={<ChartTip unit={lengthLabel(units)} />} />
        <Line type="monotone" dataKey="v" name="Waist" stroke={CSS("--warn")} strokeWidth={2.5} dot={{ r: 4, fill: CSS("--warn") }} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function StrengthChart() {
  const options = useLiveQuery(() => repo.allExerciseIdsWithLogs(), []) ?? [];
  const [sel, setSel] = useState<string>("");
  const id = sel || options[0]?.exerciseId || "";
  const hist = useLiveQuery(() => (id ? repo.exerciseHistory(id) : Promise.resolve([])), [id]) ?? [];
  const data = useMemo(
    () =>
      hist
        .map((h) => {
          const done = h.sets.filter((s) => s.done && s.weight > 0);
          if (!done.length) return null;
          const best = done.reduce((a, s) => (s.weight > a.weight ? s : a), done[0]);
          const e1 = Math.max(...done.map((s) => epley1RM(s.weight, s.reps)));
          return { label: fmtShort(h.date), best: best.weight, e1rm: e1 };
        })
        .filter((x): x is { label: string; best: number; e1rm: number } => Boolean(x)),
    [hist],
  );
  if (!options.length) return <Empty>No sets logged yet. Check off a set on a gym day to see it here.</Empty>;
  return (
    <div>
      <label className="label" htmlFor="ex-select">Exercise</label>
      <select id="ex-select" className="input mb-3" value={id} onChange={(e) => setSel(e.target.value)}>
        {options.map((o) => <option key={o.exerciseId} value={o.exerciseId}>{o.name}</option>)}
      </select>
      {data.length === 0 ? <Empty>No weighted sets for this exercise.</Empty> : (
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke={CSS("--line")} vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} />
            <Tooltip content={<ChartTip unit="kg" />} />
            <Line type="monotone" dataKey="best" name="Best set" stroke={CSS("--accent")} strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
            <Line type="monotone" dataKey="e1rm" name="Est. 1RM" stroke={CSS("--success")} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

function ProteinChart({ summaries, band }: { summaries: DaySummary[]; band: [number, number] }) {
  const data = summaries.map((s) => ({ label: `${WEEKDAY_SHORT[weekdayOf(s.date) - 1][0]}${dayOfMonth(s.date)}`, short: fmtShort(s.date), p: s.input.meals.length ? Math.round(s.protein) : null }));
  if (data.every((d) => d.p === null)) return <Empty>No meals logged yet. Tap "Eaten" on today's meals to start.</Empty>;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap={1}>
        <CartesianGrid stroke={CSS("--line")} vertical={false} />
        <XAxis dataKey="short" tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} interval={6} />
        <YAxis domain={[0, Math.max(band[1] + 20, 160)]} tick={{ fontSize: 10, fill: CSS("--muted") }} tickLine={false} axisLine={false} />
        <Tooltip content={<ChartTip unit="g" />} />
        <ReferenceArea y1={band[0]} y2={band[1]} fill={CSS("--success")} fillOpacity={0.15} />
        <Bar dataKey="p" name="Protein" fill={CSS("--accent")} radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

