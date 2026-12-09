import { useState } from "react";
import { firstQty, FOOD_GROUPS, FOODS, type Food, type Picks } from "../lib/foods";

/** Group chips + stepper list over the fixed food chart. Opens on the group of the first pick. */
export function FoodPicker({ picks, onChange }: { picks: Picks; onChange: (next: Picks) => void }) {
  const [group, setGroup] = useState<Food["group"]>(() => {
    const firstId = Object.keys(picks)[0];
    return FOODS.find((f) => f.id === firstId)?.group ?? "Staples";
  });
  const change = (f: Food, delta: number) => {
    const cur = picks[f.id] ?? 0;
    const next = { ...picks, [f.id]: cur === 0 && delta > 0 ? firstQty(f) : Math.max(0, Math.round((cur + delta) * 2) / 2) };
    if (!next[f.id]) delete next[f.id];
    onChange(next);
  };
  return (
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
                <button className="tap h-9 w-9 min-h-0 min-w-0 bg-surface2 font-bold" aria-label={`Less ${f.name}`} onClick={() => change(f, -f.step)} disabled={!q}>−</button>
                <span className="num text-sm w-12 text-center">{q ? (f.unit === "100g" ? `${Math.round(q * 100)} g` : q) : "–"}</span>
                <button className="tap h-9 w-9 min-h-0 min-w-0 bg-accent text-onAccent font-bold" aria-label={`More ${f.name}`} onClick={() => change(f, f.step)}>+</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
