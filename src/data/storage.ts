import { SCHEMA_VERSION, StoreSchema, type IncidentStore } from "./schema";

export const STORAGE_KEY = "incident-commander-console.v1";

export function emptyStore(): IncidentStore {
  return { schemaVersion: SCHEMA_VERSION, incidents: [] };
}

function defaultStorage(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

/** Anything unreadable or from an unknown schema version falls back to an empty store. */
export function loadStore(storage: Storage | null = defaultStorage()): IncidentStore {
  if (!storage) return emptyStore();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed: unknown = JSON.parse(raw);
    const result = StoreSchema.safeParse(parsed);
    if (!result.success) return emptyStore();
    return result.data;
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: IncidentStore, storage: Storage | null = defaultStorage()): boolean {
  const parsed = StoreSchema.safeParse(store);
  if (!parsed.success) return false;
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

export function clearStore(storage: Storage | null = defaultStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    /* storage can be unavailable or blocked; nothing useful to do */
  }
}
