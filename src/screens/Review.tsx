import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { repo } from "../db/repo";
import { useSettings } from "../hooks/useSettings";
import { useToday } from "../hooks/useToday";
import { addDays, fmtRange, weekStart, weekdayOf, WEEKDAY_SHORT } from "../lib/dates";
import { fmtMin, summarizeRange, summarizeWeek } from "../lib/progress";
import { evaluateReview, fmtKg, weightChangeOverWeeks } from "../lib/review";
import { Card } from "../components/ui";
import { kgToDisplay, weightLabel } from "../lib/units";

export default function Review() {
  const todayStr = useToday();
  const settings = useSettings();
  const plan = useLiveQuery(() => repo.getPlan(), []);
  const lastWeekStart = addDays(weekStart(todayStr), -7);
  const lastWeekEnd = addDays(lastWeekStart, 6);
  const summaries = useLiveQuery(
    () => (plan ? summarizeRange(repo, plan, settings, lastWeekStart, lastWeekEnd) : Promise.resolve(undefined)),
    [plan, settings, lastWeekStart, lastWeekEnd],
  );
  const bodyLogs = useLiveQuery(() => repo.allBodyLogs(), []) ?? [];

  if (!summaries) return <p className="text-muted">Loading…</p>;

  const week = summarizeWeek(summaries, lastWeekStart, lastWeekEnd);
  const weighIns = bodyLogs.filter((b) => b.weightKg !== undefined && b.date <= todayStr);
  const waists = bodyLogs.filter((b) => b.waistCm !== undefined && b.date <= todayStr);
  const change1w = weightChangeOverWeeks(weighIns, 1);
  const result = evaluateReview({
    weighIns, waists, avgScore: week.avgScore, avgProtein: week.avgProtein, asOf: todayStr, proteinFloor: settings.proteinTarget[0],
  });
  const latest = weighIns[weighIns.length - 1];

  return (
    <div className="space-y-4">
      <header>
        <Link to="/progress" className="text-sm font-semibold text-accent">← Progress</Link>
        <h1 className="text-2xl font-extrabold mt-1">Weekly review</h1>
        <p className="text-sm text-muted">Last week · {fmtRange(lastWeekStart)}</p>
      </header>

      <Card title="Last week">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="label">Weight change</p>
            <p className="num text-2xl">{change1w !== undefined ? fmtKg(change1w) : "–"}</p>
            {latest && <p className="text-xs text-muted">latest {kgToDisplay(latest.weightKg!, settings.units)} {weightLabel(settings.units)}</p>}
          </div>
          <div>
            <p className="label">Average score</p>
            <p className="num text-2xl">{week.daysWithData ? Math.round(week.avgScore) : "–"}</p>
            <p className="text-xs text-muted">{week.daysWithData} days logged</p>
          </div>
          <div>
            <p className="label">Workouts</p>
            <p className="num text-2xl">{week.workoutsDone} <span className="text-base text-muted">/ {week.workoutsPlanned}</span></p>
          </div>
          <div>
            <p className="label">Focus time</p>
            <p className="num text-2xl">{fmtMin(week.focusMin)}</p>
            <p className="text-xs text-muted">{week.focusMin >= settings.focusHoursTarget * 60 ? "Full marks" : `of ${settings.focusHoursTarget} h target`}</p>
          </div>
          <div>
            <p className="label">Protein average</p>
            <p className="num text-2xl">{week.avgProtein ? Math.round(week.avgProtein) : "–"} <span className="text-base text-muted">g</span></p>
          </div>
        </div>
      </Card>

      {summaries.some((d) => d.input.day?.focusNote || d.input.day?.focusMin) && (
        <Card title="Focus log">
          <ul className="divide-y divide-line">
            {summaries.filter((d) => d.input.day?.focusNote || d.input.day?.focusMin).map((d) => (
              <li key={d.date} className="py-2 flex gap-3">
                <span className="text-xs font-semibold text-muted w-12 shrink-0 pt-0.5">{WEEKDAY_SHORT[weekdayOf(d.date) - 1]}</span>
                <div className="min-w-0">
                  <p className="text-sm num">{fmtMin(d.input.day?.focusMin ?? 0)}</p>
                  {d.input.day?.focusNote && <p className="text-sm text-muted">{d.input.day.focusNote}</p>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Suggestion">
        <p className="text-base leading-relaxed">{result.text}</p>
        {(result.weightChange3w !== undefined || result.weightChange4w !== undefined) && (
          <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted">
            {result.weightChange3w !== undefined && <div><dt>3-week change</dt><dd className="num text-ink">{fmtKg(result.weightChange3w)}</dd></div>}
            {result.monthlyPace !== undefined && <div><dt>Monthly pace</dt><dd className="num text-ink">{fmtKg(result.monthlyPace)}</dd></div>}
          </dl>
        )}
        <p className="text-xs text-muted mt-4">Suggestions are text only. You decide whether to change anything. Edit meals in the Plan tab if you do.</p>
      </Card>
    </div>
  );
}
