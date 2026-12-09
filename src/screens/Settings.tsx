import { useRef, useState } from "react";
import { repo } from "../db/repo";
import { useSettings } from "../hooks/useSettings";
import type { Settings } from "../lib/types";
import { Card, Field, Segmented, Sheet } from "../components/ui";
import { signIn, signOut, syncNow, useSyncState } from "../sync/sync";

export default function SettingsScreen() {
  const s = useSettings();
  const save = (patch: Partial<Settings>) => repo.saveSettings({ ...s, ...patch });
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState("");

  const exportJson = async () => {
    const data = await repo.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lean-bulk-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg("Exported.");
  };
  const importJson = async (f?: File) => {
    if (!f) return;
    try {
      const text = await f.text();
      const data = JSON.parse(text);
      if (!confirm("Importing replaces everything currently in the app with the file's contents. Continue?")) return;
      await repo.importAll(data);
      setMsg("Imported. Everything from the file is now loaded.");
    } catch (e) {
      setMsg(`Import failed: ${(e as Error).message}`);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const reset = async () => {
    await repo.resetAll();
    setResetOpen(false);
    setResetText("");
    location.reload();
  };

  const Num = ({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) => (
    <Field label={label}>
      <input className="input num" inputMode="decimal" step={step} type="number" value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
    </Field>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Settings</h1>

      <Card title="Daily targets">
        <div className="grid grid-cols-2 gap-3">
          <Num label="Kcal from" value={s.kcalTarget[0]} onChange={(v) => save({ kcalTarget: [v, s.kcalTarget[1]] })} />
          <Num label="Kcal to" value={s.kcalTarget[1]} onChange={(v) => save({ kcalTarget: [s.kcalTarget[0], v] })} />
          <Num label="Protein from (g)" value={s.proteinTarget[0]} onChange={(v) => save({ proteinTarget: [v, s.proteinTarget[1]] })} />
          <Num label="Protein to (g)" value={s.proteinTarget[1]} onChange={(v) => save({ proteinTarget: [s.proteinTarget[0], v] })} />
          <Num label="Water (glasses)" value={s.waterGlassesTarget} onChange={(v) => save({ waterGlassesTarget: v })} />
          <Num label="Sleep (hours)" value={s.sleepTarget} step={0.5} onChange={(v) => save({ sleepTarget: v })} />
          <Num label="Focus hours a week" value={s.focusHoursTarget} step={0.5} onChange={(v) => save({ focusHoursTarget: v })} />
        </div>
        <p className="text-xs text-muted mt-2">Scoring: protein counts to the lower target, calories score fully inside the band, plus water glasses and sleep hours.</p>
      </Card>

      <Card title="Units">
        <Segmented label="Units" value={s.units} onChange={(units) => save({ units })} options={[{ value: "metric", label: "kg · cm" }, { value: "imperial", label: "lb · in" }]} />
      </Card>

      <Card title="Theme">
        <Segmented label="Theme" value={s.theme} onChange={(theme) => save({ theme })} options={[{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
      </Card>

      <SyncCard />

      <Card title="Your data">
        <p className="text-sm text-muted mb-3">Everything stays on this device. Export a backup any time, and import it on a new phone or browser.</p>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-primary" onClick={exportJson}>Export JSON</button>
          <label className="btn-ghost cursor-pointer">
            Import JSON
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => importJson(e.target.files?.[0])} />
          </label>
        </div>
        {msg && <p className="text-sm mt-3 text-muted" role="status">{msg}</p>}
        <div className="mt-6 pt-4 border-t border-line">
          <button className="btn-danger w-full" onClick={() => setResetOpen(true)}>Reset all data</button>
        </div>
      </Card>

      <p className="text-center text-xs text-muted">Lean-Bulk Tracker · data on this device, optionally mirrored to your own Google Drive</p>

      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} title="Reset all data?">
        <p className="text-sm mb-3">This deletes every log, weigh-in, photo and plan edit on this device. It cannot be undone. Export a backup first if you might want this back.</p>
        <Field label='Type "reset" to confirm'>
          <input className="input" value={resetText} onChange={(e) => setResetText(e.target.value)} autoFocus />
        </Field>
        <div className="flex gap-2 mt-4">
          <button className="btn-ghost flex-1" onClick={() => setResetOpen(false)}>Cancel</button>
          <button className="btn-danger flex-1 disabled:opacity-40" disabled={resetText.trim().toLowerCase() !== "reset"} onClick={reset}>Delete everything</button>
        </div>
      </Sheet>
    </div>
  );
}

function SyncCard() {
  const sync = useSyncState();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const doSignIn = async () => {
    setBusy(true); setErr(null);
    try { await signIn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const last = sync.lastSyncAt ? new Date(sync.lastSyncAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "never";
  return (
    <Card title="Google Drive sync">
      {!sync.configured ? (
        <p className="text-sm text-muted">Not set up yet. Add a Google client ID to <code>.env</code> as <code>VITE_GOOGLE_CLIENT_ID</code> and rebuild. Until then the app is local only.</p>
      ) : !sync.user ? (
        <>
          <p className="text-sm text-muted mb-3">Sign in to keep a copy of your data in a "Lean-Bulk Tracker" folder in your own Google Drive. Any device where you sign in with the same account syncs from it. The app can only see the file it creates, nothing else in your Drive.</p>
          <button className="btn-primary w-full" onClick={doSignIn} disabled={busy}>{busy ? "Opening Google…" : "Sign in with Google"}</button>
          {err && <p className="text-sm text-danger mt-2" role="alert">{err}</p>}
        </>
      ) : (
        <>
          <div className="flex items-center gap-3">
            {sync.user.picture && <img src={sync.user.picture} alt="" className="h-10 w-10 rounded-full" referrerPolicy="no-referrer" />}
            <div className="min-w-0">
              <p className="font-semibold truncate">{sync.user.name ?? sync.user.email}</p>
              <p className="text-xs text-muted truncate">{sync.user.email}</p>
            </div>
          </div>
          <p className="text-sm text-muted mt-3" role="status">
            {sync.status === "syncing" ? "Syncing…" : sync.status === "offline" ? "Offline. Will sync when back online." : sync.status === "needs-signin" ? "Session expired. Tap Sync now to sign in again." : sync.status === "error" ? `Sync failed: ${sync.message}` : sync.pending ? "Changes waiting to sync." : `Last synced ${last}.`}
          </p>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button className="btn-primary" onClick={() => syncNow({ interactive: true })} disabled={sync.status === "syncing"}>Sync now</button>
            <button className="btn-ghost" onClick={() => { if (confirm("Sign out? Your data stays on this device and in your Drive.")) signOut(); }}>Sign out</button>
          </div>
          <p className="text-xs text-muted mt-3">Photos stay on the device they were taken on. Everything else syncs.</p>
        </>
      )}
    </Card>
  );
}
