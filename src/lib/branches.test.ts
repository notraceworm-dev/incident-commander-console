import { describe, expect, it } from "vitest";
import { actionsCsv, eventLogCsv, postIncidentJson, postIncidentMarkdown } from "./exporters";
import { generateUpdate } from "./updateText";
import { appendEvent } from "./events";
import { formatDateTime, formatExportStamp, formatTime } from "./time";
import { addAction, addDecision, addWorkstream, setActionStatus } from "./incidentOps";
import type { IncidentEvent, MajorIncident } from "../data/schema";
import { FIXED_ISO, FIXED_NOW, freshIncidentFixture, sampleIncidentFixture } from "../test/fixtures/incident";

const opts = { timeZone: "UTC" };
const at = new Date(FIXED_NOW).toISOString();

describe("time branch edges", () => {
  it("rejects invalid date objects and non-finite numbers", () => {
    expect(formatDateTime(Number.NaN)).toBe("invalid time");
    expect(formatTime(new Date(Number.NaN))).toBe("invalid time");
    expect(formatExportStamp(Number.NaN)).toBe("invalid");
  });

  it("accepts Date objects", () => {
    expect(formatDateTime(new Date("2026-12-09T10:00:00Z"), "UTC")).toContain("09 Dec 2026");
  });
});

describe("event append with a plain object", () => {
  it("freezes a non-frozen event", () => {
    const incident = freshIncidentFixture();
    const event: IncidentEvent = {
      id: "evt-manual",
      at: FIXED_ISO,
      type: "note",
      author: "Alex",
      message: "Manual entry",
    };
    const updated = appendEvent(incident, event);
    expect(Object.isFrozen(updated.events.at(-1))).toBe(true);
  });
});

describe("exporters on an almost-empty incident", () => {
  function sparse(): MajorIncident {
    const fresh = freshIncidentFixture();
    const withAction = addAction(
      fresh,
      { title: "Complete the review", owner: "", workstreamId: null, priority: "low", dueAt: at },
      "Alex Chen",
      at,
    );
    const done = setActionStatus(withAction, withAction.actions[0].id, "done", "Alex Chen", at);
    return {
      ...done,
      phase: "Closed",
      closedAt: at,
      updates: [{ id: "upd-1", at, type: "periodic" as const, audience: "technical" as const, text: "internal only" }],
      decisions: [],
      workstreams: [],
    };
  }

  it("renders empty sections and completed actions without a workstream", () => {
    const md = postIncidentMarkdown(sparse(), FIXED_NOW, opts);
    expect(md).toContain("No decisions were logged.");
    expect(md).toContain("No workstreams were recorded.");
    expect(md).toContain("Done (");
    expect(md).toContain("Closed:");
    // No client update and no explicit first update mean those key-time rows are absent.
    expect(md).toContain("First update sent");
    expect(md).not.toContain("Client first notified");
  });

  it("handles an incident with no updates at all in CSV and JSON", () => {
    const empty = { ...freshIncidentFixture(), updates: [], actions: [], events: [] };
    expect(eventLogCsv(empty).split("\r\n")).toHaveLength(1);
    expect(actionsCsv(empty).split("\r\n")).toHaveLength(1);
    const json = JSON.parse(postIncidentJson(empty, FIXED_NOW, opts)) as { derived: { updatesSent: number } };
    expect(json.derived.updatesSent).toBe(0);
  });

  it("renders decisions with pipes safely", () => {
    const incident = addDecision(
      sampleIncidentFixture(),
      { decision: "A | B", madeBy: "Alex", rationale: "pipe | test" },
      "Alex",
      at,
    );
    expect(postIncidentMarkdown(incident, FIXED_NOW, opts)).toContain("A \\| B");
  });
});

describe("update text branch edges", () => {
  const blank = { ...freshIncidentFixture(), roles: [], bridge: { callLink: "", dialIn: "", chatChannel: "" } };

  it("omits the bridge and shows an unassigned contact", () => {
    const text = generateUpdate(blank, "initial", "technical", Date.parse(blank.declaredAt), opts);
    expect(text).not.toContain("BRIDGE");
    expect(text).toContain("Unassigned — Incident commander");
  });

  it("renders partial bridge lines", () => {
    const partial = { ...blank, bridge: { callLink: "", dialIn: "+1-555-0101", chatChannel: "" } };
    const text = generateUpdate(partial, "periodic", "management", Date.parse(partial.declaredAt), opts);
    expect(text).toContain("Dial-in: +1-555-0101");
    expect(text).not.toContain("Call:");
    expect(text).not.toContain("Chat:");
  });

  it("renders workstreams without owner or note", () => {
    const incident = addWorkstream(blank, { name: "Forensics", owner: "" }, "Alex", at);
    const text = generateUpdate(incident, "periodic", "technical", FIXED_NOW, opts);
    expect(text).toContain("- Forensics — Not started");
  });

  it("omits next steps when only completed actions remain", () => {
    const incident = addAction(
      blank,
      { title: "Done thing", owner: "Alex", workstreamId: null, priority: "low", dueAt: at },
      "Alex",
      at,
    );
    const done = setActionStatus(incident, incident.actions[0].id, "done", "Alex", at);
    const text = generateUpdate(done, "periodic", "technical", FIXED_NOW, opts);
    expect(text).not.toContain("NEXT STEPS");
    expect(text).toContain("No open actions");
  });

  it("falls back when containment evidence is missing", () => {
    const text = generateUpdate(blank, "containment", "management", FIXED_NOW, opts);
    expect(text).toContain("Containment workstreams are being confirmed");
  });

  it("includes rationale only when present", () => {
    const withDecision = addDecision(
      blank,
      { decision: "Declare P1", madeBy: "Alex", rationale: "" },
      "Alex",
      at,
    );
    const text = generateUpdate(withDecision, "major", "management", FIXED_NOW, opts);
    expect(text).toContain("Declare P1 (Alex)");
    expect(text).not.toContain("— \n");
  });
});
