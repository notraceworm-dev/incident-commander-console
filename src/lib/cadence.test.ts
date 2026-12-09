import { describe, expect, it } from "vitest";
import {
  WARNING_THRESHOLD_MS,
  cadenceInfo,
  cadenceIntervalMinutes,
  incidentDurationMs,
  nextUpdateDueAt,
} from "./cadence";
import { changePriority, markUpdateSent } from "./incidentOps";
import { FIXED_NOW, freshIncidentFixture, sampleIncidentFixture } from "../test/fixtures/incident";

describe("cadenceIntervalMinutes", () => {
  it("uses the priority-specific interval", () => {
    const sample = sampleIncidentFixture();
    expect(cadenceIntervalMinutes(sample)).toBe(30);
    const p2 = { ...sample, priority: "P2" as const };
    expect(cadenceIntervalMinutes(p2)).toBe(60);
  });

  it("falls back to 30 for a corrupt interval", () => {
    const sample = sampleIncidentFixture();
    expect(cadenceIntervalMinutes({ ...sample, cadence: { ...sample.cadence, p1Minutes: 0 } })).toBe(30);
  });
});

describe("cadenceInfo", () => {
  it("computes the due time from the anchor and interval", () => {
    const sample = sampleIncidentFixture();
    const anchor = Date.parse(sample.cadenceAnchorAt);
    expect(nextUpdateDueAt(sample)).toBe(anchor + 30 * 60_000);
    expect(cadenceInfo(sample, FIXED_NOW).dueAt).toBe(new Date(anchor + 30 * 60_000).toISOString());
  });

  it("is ok when more than five minutes remain", () => {
    const sample = sampleIncidentFixture();
    const earlier = { ...sample, cadenceAnchorAt: new Date(FIXED_NOW - 10 * 60_000).toISOString() };
    expect(cadenceInfo(earlier, FIXED_NOW).state).toBe("ok");
  });

  it("warns at exactly five minutes and inside the window", () => {
    const sample = sampleIncidentFixture();
    const due = nextUpdateDueAt(sample);
    expect(cadenceInfo(sample, FIXED_NOW).state).toBe("warning");
    expect(cadenceInfo(sample, due - WARNING_THRESHOLD_MS).state).toBe("warning");
    expect(cadenceInfo(sample, due - 1000).state).toBe("warning");
    expect(cadenceInfo(sample, due - WARNING_THRESHOLD_MS - 1).state).toBe("ok");
  });

  it("is overdue one millisecond past due", () => {
    const sample = sampleIncidentFixture();
    const due = nextUpdateDueAt(sample);
    const info = cadenceInfo(sample, due + 1);
    expect(info.state).toBe("overdue");
    expect(info.remainingMs).toBe(-1);
  });

  it("is closed when the incident is closed", () => {
    const closed = { ...sampleIncidentFixture(), phase: "Closed" as const };
    expect(cadenceInfo(closed, FIXED_NOW).state).toBe("closed");
  });

  it("restarts when an update is marked sent", () => {
    const sample = sampleIncidentFixture();
    const at = new Date(FIXED_NOW).toISOString();
    const updated = markUpdateSent(sample, { type: "periodic", audience: "client", text: "hello" }, "IC", at);
    expect(cadenceInfo(updated, FIXED_NOW).remainingMs).toBe(30 * 60_000);
  });

  it("restarts after a priority change", () => {
    const sample = sampleIncidentFixture();
    const at = new Date(FIXED_NOW).toISOString();
    const changed = changePriority(sample, "P2", "Client impact narrowed", "Priya Raman", at);
    expect(changed.cadenceAnchorAt).toBe(at);
    expect(cadenceInfo(changed, FIXED_NOW).remainingMs).toBe(60 * 60_000);
  });
});

describe("incidentDurationMs", () => {
  it("measures to now while open", () => {
    const sample = sampleIncidentFixture();
    expect(incidentDurationMs(sample, FIXED_NOW)).toBe(74 * 60_000);
  });

  it("measures to close when closed, never negative", () => {
    const sample = sampleIncidentFixture();
    const closed = { ...sample, closedAt: new Date(FIXED_NOW).toISOString() };
    expect(incidentDurationMs(closed, FIXED_NOW)).toBe(74 * 60_000);
    expect(incidentDurationMs({ ...sample, closedAt: new Date(FIXED_NOW - 3_600_000).toISOString() }, FIXED_NOW)).toBe(14 * 60_000);
  });

  it("is zero for a fresh incident", () => {
    const fresh = freshIncidentFixture();
    expect(incidentDurationMs(fresh, Date.parse(fresh.declaredAt))).toBe(0);
  });
});
