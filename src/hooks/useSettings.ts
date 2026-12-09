import { useLiveQuery } from "dexie-react-hooks";
import { repo } from "../db/repo";
import { DEFAULT_SETTINGS, type Settings } from "../lib/types";

export function useSettings(): Settings {
  return useLiveQuery(() => repo.getSettings(), [], DEFAULT_SETTINGS) ?? DEFAULT_SETTINGS;
}
