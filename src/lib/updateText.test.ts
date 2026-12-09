import { describe, expect, it } from "vitest";
import { generateUpdate } from "./updateText";
import type { Audience, UpdateType } from "../data/schema";
import { AUDIENCE_LABELS, UPDATE_TYPE_LABELS } from "../data/schema";
import { FIXED_NOW, freshIncidentFixture, sampleIncidentFixture } from "../test/fixtures/incident";

const TYPES: UpdateType[] = ["initial", "periodic", "major", "containment", "resolution"];
const AUDIENCES: Audience[] = ["technical", "management", "executive", "client"];
const opts = { timeZone: "UTC" };

describe("generateUpdate", () => {
  it("generates a non-empty update for every type and audience", () => {
    const incident = sampleIncidentFixture();
    for (const type of TYPES) {
      for (const audience of AUDIENCES) {
        const text = generateUpdate(incident, type, audience, FIXED_NOW, opts);
        expect(text.length).toBeGreaterThan(200);
        expect(text).toContain("INC-2026-0007");
        expect(text).toContain(UPDATE_TYPE_LABELS[type]);
        expect(text).toContain(AUDIENCE_LABELS[audience]);
        expect(text).toContain("NEXT UPDATE");
        expect(text.endsWith("\n")).toBe(true);
      }
    }
  });

  it("keeps real indicators for the technical audience and defangs the rest", () => {
    const incident = sampleIncidentFixture();
    const technical = generateUpdate(incident, "periodic", "technical", FIXED_NOW, opts);
    const client = generateUpdate(incident, "periodic", "client", FIXED_NOW, opts);
    expect(technical).toContain("10.20.14.77");
    expect(technical).not.toContain("10[.]20[.]14[.]77");
    expect(client).toContain("10[.]20[.]14[.]77");
    expect(client).not.toContain("10.20.14.77");
  });

  it("tailors sections by audience", () => {
    const incident = sampleIncidentFixture();
    expect(generateUpdate(incident, "periodic", "technical", FIXED_NOW, opts)).toContain("CURRENT HYPOTHESIS");
    expect(generateUpdate(incident, "periodic", "executive", FIXED_NOW, opts)).not.toContain("CURRENT HYPOTHESIS");
    expect(generateUpdate(incident, "periodic", "executive", FIXED_NOW, opts)).toContain("WORKSTREAM SUMMARY");
    expect(generateUpdate(incident, "periodic", "client", FIXED_NOW, opts)).toContain("WHAT WE ARE DOING");
    expect(generateUpdate(incident, "periodic", "client", FIXED_NOW, opts)).not.toContain("DECISIONS");
  });

  it("includes the bridge for internal audiences only", () => {
    const incident = sampleIncidentFixture();
    expect(generateUpdate(incident, "periodic", "technical", FIXED_NOW, opts)).toContain("meet.example.com");
    expect(generateUpdate(incident, "periodic", "client", FIXED_NOW, opts)).not.toContain("Dial-in");
  });

  it("adds containment evidence and SLA results where relevant", () => {
    const incident = sampleIncidentFixture();
    expect(generateUpdate(incident, "containment", "management", FIXED_NOW, opts)).toContain("CONTAINMENT EVIDENCE");
    expect(generateUpdate(incident, "resolution", "management", FIXED_NOW, opts)).toContain("SLA RESULTS");
  });

  it("handles an empty incident with sensible defaults", () => {
    const fresh = { ...freshIncidentFixture(), summary: "", impact: "", workstreams: [], actions: [] };
    const text = generateUpdate(fresh, "initial", "executive", Date.parse(fresh.declaredAt), opts);
    expect(text).toContain("No verified summary recorded yet");
    expect(text).toContain("Impact is still being assessed");
    expect(text).toContain("No workstreams recorded");
    expect(text).toContain("No open actions");
  });

  it("stops the cadence line when the incident is closed", () => {
    const closed = { ...sampleIncidentFixture(), phase: "Closed" as const, closedAt: new Date(FIXED_NOW).toISOString() };
    expect(generateUpdate(closed, "resolution", "client", FIXED_NOW, opts)).toContain("No further updates are scheduled");
  });

  it("marks an overdue cadence", () => {
    const incident = sampleIncidentFixture();
    const late = FIXED_NOW + 60 * 60_000;
    expect(generateUpdate(incident, "periodic", "technical", late, opts)).toContain("overdue by");
  });

  it("snapshots every type for the technical team", () => {
    const incident = sampleIncidentFixture();
    for (const type of TYPES) {
      expect(generateUpdate(incident, type, "technical", FIXED_NOW, opts)).toMatchSnapshot(type);
    }
  });

  it("snapshots every audience for a periodic update", () => {
    const incident = sampleIncidentFixture();
    for (const audience of AUDIENCES) {
      expect(generateUpdate(incident, "periodic", audience, FIXED_NOW, opts)).toMatchSnapshot(audience);
    }
  });
});
