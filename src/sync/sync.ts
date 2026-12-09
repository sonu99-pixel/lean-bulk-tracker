// Orchestrates: local IndexedDB  <->  one JSON file in the user's Google Drive.
// Local is always the source of truth for the UI. Sync = download remote, merge, write merged locally, upload merged.
import { useSyncExternalStore } from "react";
import { db } from "../db/db";
import { setWriteListener } from "../db/repo";
import { TABLES, forUpload, mergeSnapshots, type Snapshot, type TableName } from "./merge";
import * as drive from "./drive";

export interface SyncState {
  configured: boolean;
  user: drive.GoogleUser | null;
  status: "idle" | "syncing" | "error" | "offline" | "needs-signin";
  lastSyncAt: number | null;
  message: string | null;
  pending: boolean;
}

let state: SyncState = {
  configured: drive.configured(),
  user: drive.storedUser(),
  status: "idle",
  lastSyncAt: Number(localStorage.getItem("lbt.sync.lastAt")) || null,
  message: null,
  pending: false,
};
const listeners = new Set<() => void>();
function set(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function useSyncState(): SyncState {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}

const FILE_FORMAT = { app: "lean-bulk-tracker", schema: 1 };

async function collectLocal(): Promise<Snapshot> {
  const snap = {} as Snapshot;
  for (const t of TABLES) snap[t] = (await db.table(t).toArray()) as Record<string, unknown>[];
  return snap;
}

async function applyLocal(merged: Snapshot) {
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      const table = db.table(t as TableName);
      const rows = merged[t];
      // Blobs (photos) only live locally. Keep the local photo when the merged row has none.
      if (t === "bodyLogs") {
        const local = (await table.toArray()) as Record<string, unknown>[];
        const photos = new Map(local.filter((r) => r.photo).map((r) => [String(r.date), r.photo]));
        for (const r of rows) if (!r.photo && photos.has(String(r.date))) r.photo = photos.get(String(r.date));
      }
      await table.bulkPut(rows);
    }
  });
}

let running: Promise<void> | null = null;
let timer: number | null = null;

export async function syncNow(opts: { interactive?: boolean } = {}): Promise<void> {
  if (!state.configured || !state.user) return;
  if (running) return running;
  if (!navigator.onLine) { set({ status: "offline", message: "Offline. Will sync when back online.", pending: true }); return; }
  running = (async () => {
    set({ status: "syncing", message: null });
    try {
      const token = await drive.getAccessToken(Boolean(opts.interactive));
      const remoteFile = await drive.findDataFile(token);
      const local = await collectLocal();
      let merged = local;
      if (remoteFile) {
        const remote = (await drive.downloadJson(token, remoteFile.id)) as { app?: string; tables?: Snapshot };
        if (remote?.app === FILE_FORMAT.app && remote.tables) merged = mergeSnapshots(local, remote.tables);
      }
      await applyLocal(merged);
      await drive.uploadJson(token, remoteFile?.id ?? null, { ...FILE_FORMAT, exportedAt: new Date().toISOString(), tables: forUpload(merged) });
      const now = Date.now();
      localStorage.setItem("lbt.sync.lastAt", String(now));
      set({ status: "idle", lastSyncAt: now, message: null, pending: false });
    } catch (e) {
      const msg = (e as Error).message || "Sync failed.";
      set({ status: msg.includes("Sign in") ? "needs-signin" : "error", message: msg, pending: true });
    } finally {
      running = null;
    }
  })();
  return running;
}

/** Debounced sync after local writes. */
export function scheduleSync(delayMs = 4000) {
  if (!state.configured || !state.user) return;
  set({ pending: true });
  if (timer) window.clearTimeout(timer);
  timer = window.setTimeout(() => { timer = null; void syncNow(); }, delayMs);
}

export async function signIn() {
  const user = await drive.signIn();
  set({ user, status: "idle", message: null });
  await syncNow({ interactive: true });
}

export function signOut() {
  drive.signOut();
  set({ user: null, status: "idle", message: null, pending: false, lastSyncAt: null });
  localStorage.removeItem("lbt.sync.lastAt");
}

/** Call once at app start. */
export function initSync() {
  setWriteListener(() => scheduleSync());
  window.addEventListener("online", () => { if (state.user) void syncNow(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && state.user) void syncNow(); });
  if (state.user && navigator.onLine) void syncNow();
}
