import { describe, expect, it } from "vitest";
import { appendEvent, appendEvents, createEvent } from "./events";
import { FIXED_ISO } from "../test/fixtures/incident";
import { freshIncidentFixture } from "../test/fixtures/incident";

describe("createEvent", () => {
  it("normalises the timestamp and trims the author", () => {
    const event = createEvent("note", "hello", "  Alex  ", "2026-12-09T10:00:00Z");
    expect(event.at).toBe("2026-12-09T10:00:00.000Z");
    expect(event.author).toBe("Alex");
    expect(event.id).toMatch(/^evt-/);
  });

  it("falls back to 'unknown' for an empty author", () => {
    expect(createEvent("note", "hello", "   ", FIXED_ISO).author).toBe("unknown");
  });

  it("is frozen", () => {
    const event = createEvent("note", "hello", "Alex", FIXED_ISO);
    expect(Object.isFrozen(event)).toBe(true);
  });
});

describe("appendEvent", () => {
  it("returns a new incident and leaves the original untouched", () => {
    const incident = freshIncidentFixture();
    const before = incident.events.length;
    const event = createEvent("note", "Bridge reset", "Alex", FIXED_ISO);
    const updated = appendEvent(incident, event);
    expect(updated).not.toBe(incident);
    expect(updated.events).toHaveLength(before + 1);
    expect(incident.events).toHaveLength(before);
    expect(updated.events.at(-1)).toEqual(event);
    expect(updated.updatedAt).toBe(event.at);
  });

  it("keeps existing entries in order", () => {
    const incident = freshIncidentFixture();
    const updated = appendEvents(incident, [
      createEvent("note", "one", "Alex", FIXED_ISO),
      createEvent("note", "two", "Alex", FIXED_ISO),
    ]);
    expect(updated.events.slice(-2).map((event) => event.message)).toEqual(["one", "two"]);
  });
});
