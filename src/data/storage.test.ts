import { describe, expect, it } from "vitest";
import { STORAGE_KEY, clearStore, emptyStore, loadStore, saveStore } from "./storage";
import { SCHEMA_VERSION, type IncidentStore } from "./schema";
import { sampleIncidentFixture } from "../test/fixtures/incident";

describe("storage", () => {
  it("starts empty and round-trips a saved store", () => {
    expect(loadStore()).toEqual(emptyStore());
    const store: IncidentStore = { schemaVersion: SCHEMA_VERSION, incidents: [sampleIncidentFixture()] };
    expect(saveStore(store)).toBe(true);
    expect(loadStore()).toEqual(store);
  });

  it("rejects corrupt JSON and unknown schema versions", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(loadStore()).toEqual(emptyStore());
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 99, incidents: [] }));
    expect(loadStore()).toEqual(emptyStore());
  });

  it("rejects a shape that fails validation", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, incidents: [{ id: 1 }] }));
    expect(loadStore()).toEqual(emptyStore());
  });

  it("refuses to save an invalid store", () => {
    const invalid = { schemaVersion: SCHEMA_VERSION, incidents: [{ nope: true }] } as never;
    expect(saveStore(invalid)).toBe(false);
  });

  it("fills defaults for records saved before IOCs and action kinds existed", () => {
    const legacy = JSON.parse(JSON.stringify(sampleIncidentFixture())) as Record<string, unknown> & {
      actions: Record<string, unknown>[];
    };
    delete legacy.iocs;
    for (const action of legacy.actions) delete action.kind;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, incidents: [legacy] }));
    const loaded = loadStore();
    expect(loaded.incidents[0].iocs).toEqual([]);
    expect(loaded.incidents[0].actions[0].kind).toBe("action");
  });

  it("clears the key", () => {
    saveStore(emptyStore());
    clearStore();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("works without a storage object", () => {
    expect(loadStore(null)).toEqual(emptyStore());
    expect(saveStore(emptyStore(), null)).toBe(false);
    expect(() => clearStore(null)).not.toThrow();
  });

  it("survives a storage that throws", () => {
    const throwing = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
      clear: () => undefined,
      key: () => null,
      length: 0,
    } as unknown as Storage;
    expect(loadStore(throwing)).toEqual(emptyStore());
    expect(saveStore(emptyStore(), throwing)).toBe(false);
    expect(() => clearStore(throwing)).not.toThrow();
  });
});
