import { describe, expect, it } from "vitest";
import { createSampleIncident } from "./sample";
import { FIXED_NOW } from "../test/fixtures/incident";
import { cadenceInfo } from "../lib/cadence";
import { actionTiming } from "../lib/actions";

describe("createSampleIncident", () => {
  const incident = createSampleIncident(FIXED_NOW);

  it("has the shape the brief requires", () => {
    expect(incident.roles).toHaveLength(7);
    expect(incident.workstreams).toHaveLength(5);
    expect(incident.actions).toHaveLength(12);
    expect(incident.decisions).toHaveLength(4);
    expect(incident.updates).toHaveLength(3);
  });

  it("uses relative times so the countdown is live", () => {
    expect(incident.declaredAt).toBe(new Date(FIXED_NOW - 74 * 60_000).toISOString());
    const cadence = cadenceInfo(incident, FIXED_NOW);
    expect(cadence.state).toBe("warning");
    expect(cadence.remainingMs).toBe(3 * 60_000);
  });

  it("contains overdue and completed actions", () => {
    const timings = incident.actions.map((action) => actionTiming(action, FIXED_NOW));
    expect(timings.filter((timing) => timing === "overdue").length).toBeGreaterThanOrEqual(2);
    expect(timings.filter((timing) => timing === "done").length).toBeGreaterThanOrEqual(1);
  });

  it("keeps the event log in chronological order with an append-only shape", () => {
    const times = incident.events.map((event) => Date.parse(event.at));
    const sorted = [...times].sort((a, b) => a - b);
    expect(times).toEqual(sorted);
    expect(incident.events[0].type).toBe("declared");
    expect(incident.events.at(-1)?.type).toBe("workstream_update");
  });

  it("uses only fictional organisations and documentation data", () => {
    const text = JSON.stringify(incident);
    expect(text).toContain("Contoso Health");
    expect(text).toContain("example.com");
    expect(text).toContain("10.20.14.77");
    expect(text).not.toMatch(/192\.168\.|8\.8\.8\.8/);
  });

  it("is deterministic for a fixed clock except for generated ids", () => {
    const again = createSampleIncident(FIXED_NOW);
    expect(again.events.map((event) => event.message)).toEqual(incident.events.map((event) => event.message));
    expect(again.cadenceAnchorAt).toBe(incident.cadenceAnchorAt);
  });
});
