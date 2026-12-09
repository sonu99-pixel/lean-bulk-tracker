// Pure merge of two snapshots. Newest updatedAt wins per record. Tombstones (deleted: true) are kept so a delete
// on one device wins over an older edit on another. Rows without updatedAt are treated as very old.
import type { Synced } from "../lib/types";

export type TableName = "plan" | "rules" | "mealLogs" | "exerciseLogs" | "sessionLogs" | "dayLogs" | "bodyLogs" | "settings";
export type Snapshot = Record<TableName, Record<string, unknown>[]>;

export const TABLES: TableName[] = ["plan", "rules", "mealLogs", "exerciseLogs", "sessionLogs", "dayLogs", "bodyLogs", "settings"];

/** Stable merge key per table. Local auto-increment ids are not stable across devices, so they are never used. */
export function mergeKey(table: TableName, row: Record<string, unknown>): string {
  switch (table) {
    case "plan": return String(row.weekday);
    case "rules": return String(row.id);
    case "mealLogs": return `${row.date}|${row.mealId}`;
    case "exerciseLogs": return `${row.date}|${row.exerciseId}`;
    case "sessionLogs":
    case "dayLogs":
    case "bodyLogs": return String(row.date);
    case "settings": return "1";
  }
}

const ts = (r: Record<string, unknown>) => (typeof r.updatedAt === "number" ? r.updatedAt : 0);

export function mergeTable(table: TableName, local: Record<string, unknown>[], remote: Record<string, unknown>[]): Record<string, unknown>[] {
  const out = new Map<string, Record<string, unknown>>();
  for (const r of local) out.set(mergeKey(table, r), r);
  for (const r of remote) {
    const k = mergeKey(table, r);
    const cur = out.get(k);
    if (!cur || ts(r) > ts(cur)) {
      if (table === "mealLogs" || table === "exerciseLogs") {
        // auto ids are device-local: drop the remote one, keep ours so Dexie updates in place
        const { id: _drop, ...rest } = r as Record<string, unknown> & { id?: unknown };
        void _drop;
        out.set(k, cur && "id" in cur ? { ...rest, id: cur.id } : rest);
      } else {
        out.set(k, r);
      }
    }
  }
  return [...out.values()];
}

export function mergeSnapshots(local: Snapshot, remote: Snapshot): Snapshot {
  const result = {} as Snapshot;
  for (const t of TABLES) result[t] = mergeTable(t, local[t] ?? [], remote[t] ?? []);
  return result;
}

/** Strip local-only fields before upload (auto ids, blobs). */
export function forUpload(snap: Snapshot): Snapshot {
  const result = {} as Snapshot;
  for (const t of TABLES) {
    result[t] = (snap[t] ?? []).map((r) => {
      const { id, photo, ...rest } = r as Record<string, unknown> & { id?: unknown; photo?: unknown };
      void photo;
      return t === "mealLogs" || t === "exerciseLogs" ? rest : (id !== undefined ? { id, ...rest } : rest);
    });
  }
  return result;
}

export type SyncedRow = Record<string, unknown> & Synced;
