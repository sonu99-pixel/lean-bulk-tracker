import { useEffect, type ReactNode } from "react";

export function Card({ children, className = "", title, right }: { children: ReactNode; className?: string; title?: ReactNode; right?: ReactNode }) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && (
        <header className="flex items-center justify-between mb-3">
          {title && <h2 className="text-sm font-bold text-muted uppercase tracking-wide">{title}</h2>}
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function ProgressBar({ value, max, tone = "accent", label }: { value: number; max: number; tone?: "accent" | "success" | "warn"; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const color = tone === "success" ? "bg-success" : tone === "warn" ? "bg-warn" : "bg-accent";
  return (
    <div className="h-2.5 w-full rounded-full bg-surface2 overflow-hidden" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(max)} aria-label={label}>
      <div className={`h-full ${color} rounded-full transition-[width]`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-black/40" aria-label="Close" onClick={onClose} />
      <div className="relative w-full max-w-[560px] bg-surface rounded-t-3xl sm:rounded-3xl p-5 pb-8 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="tap text-muted" onClick={onClose} aria-label="Close">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1 p-1 rounded-xl bg-surface2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`tap w-full text-sm font-semibold ${value === o.value ? "bg-surface shadow-sm text-ink" : "text-muted"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted mt-1">{hint}</span>}
    </label>
  );
}

export function Stepper({ value, onChange, min = 0, max = 99, step = 1, label, format }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string; format?: (v: number) => string }) {
  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={label}>
      <button className="tap bg-surface2 text-xl font-bold" aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(min, round(value - step)))}>−</button>
      <span className="num text-xl min-w-[3.5rem] text-center" aria-live="polite">{format ? format(value) : value}</span>
      <button className="tap bg-accent text-onAccent text-xl font-bold" aria-label={`Increase ${label}`} onClick={() => onChange(Math.min(max, round(value + step)))}>+</button>
    </div>
  );
}
const round = (v: number) => Math.round(v * 100) / 100;

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted text-center py-6">{children}</p>;
}

export function Check({ checked }: { checked: boolean }) {
  return (
    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full border-2 ${checked ? "bg-success border-success text-onAccent" : "border-line text-transparent"}`} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
    </span>
  );
}

export function kindTone(kind: string) {
  switch (kind) {
    case "gym": return "bg-accentSoft text-accent";
    case "swim": return "bg-successSoft text-success";
    case "football": return "bg-warnSoft text-warn";
    default: return "bg-surface2 text-muted";
  }
}
