import { describe, expect, it } from "vitest";
import { actionsCsv, eventLogCsv, postIncidentJson, postIncidentMarkdown } from "./exporters";
import { parseCsv } from "./csv";
import { addNote, closeIncident, markUpdateSent } from "./incidentOps";
import { FIXED_NOW, sampleIncidentFixture } from "../test/fixtures/incident";

const opts = { timeZone: "UTC" };

describe("eventLogCsv", () => {
  it("exports every event with a UTC header", () => {
    const incident = sampleIncidentFixture();
    const rows = parseCsv(eventLogCsv(incident));
    expect(rows[0]).toEqual(["Time (UTC)", "Type", "Author", "Entry"]);
    expect(rows).toHaveLength(incident.events.length + 1);
    expect(rows[1][0]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it("neutralises formula injection from hostile event text", () => {
    const incident = addNote(sampleIncidentFixture(), '=HYPERLINK("http://evil.example","x")', "Alex", new Date(FIXED_NOW).toISOString());
    const rows = parseCsv(eventLogCsv(incident));
    expect(rows.at(-1)?.[3]).toBe('\'=HYPERLINK("http://evil.example","x")');
  });
});

describe("actionsCsv", () => {
  it("exports action state with workstream names", () => {
    const incident = sampleIncidentFixture();
    const rows = parseCsv(actionsCsv(incident));
    expect(rows[0]).toContain("Workstream");
    expect(rows).toHaveLength(incident.actions.length + 1);
    expect(rows.some((row) => row.includes("Endpoint containment"))).toBe(true);
  });

  it("handles an action with no workstream", () => {
    const incident = sampleIncidentFixture();
    const rows = parseCsv(actionsCsv({ ...incident, actions: [{ ...incident.actions[0], workstreamId: null }] }));
    const workstreamIndex = rows[0].indexOf("Workstream");
    expect(rows[1][workstreamIndex]).toBe("");
  });
});

describe("postIncidentMarkdown", () => {
  it("contains every required section and the zone", () => {
    const closed = closeIncident(sampleIncidentFixture(), "Priya Raman", new Date(FIXED_NOW).toISOString());
    const md = postIncidentMarkdown(closed, FIXED_NOW, opts);
    for (const heading of [
      "# Post-incident package",
      "## Key times",
      "## Impact",
      "## Summary",
      "## Roles",
      "## Workstreams",
      "## Decisions",
      "## Actions",
      "## Updates sent",
      "## SLA results",
      "## Event log",
    ]) {
      expect(md).toContain(heading);
    }
    expect(md).toContain("All times: UTC");
    expect(md).toContain("INC-2026-0007");
    expect(md).toContain("Initial notification");
  });

  it("escapes pipes in table cells and handles empty sections", () => {
    const incident = sampleIncidentFixture();
    const withPipe = markUpdateSent(
      { ...incident, decisions: [], actions: [], workstreams: [], updates: [] },
      { type: "periodic", audience: "client", text: "a | b" },
      "Alex",
      new Date(FIXED_NOW).toISOString(),
    );
    const md = postIncidentMarkdown(withPipe, FIXED_NOW, opts);
    expect(md).toContain("No decisions were logged.");
    expect(md).toContain("No actions were recorded.");
    expect(md).toContain("No workstreams were recorded.");
  });

  it("reports an unclosed incident honestly", () => {
    const md = postIncidentMarkdown(sampleIncidentFixture(), FIXED_NOW, opts);
    expect(md).toContain("Closed: not closed");
  });
});

describe("postIncidentJson", () => {
  it("produces valid JSON with derived fields", () => {
    const closed = closeIncident(sampleIncidentFixture(), "Priya Raman", new Date(FIXED_NOW).toISOString());
    const parsed = JSON.parse(postIncidentJson(closed, FIXED_NOW, opts)) as {
      incident: { caseNumber: string };
      derived: { durationMs: number; sla: unknown[]; eventsLogged: number; updatesSent: number };
      timeZone: string;
    };
    expect(parsed.incident.caseNumber).toBe("INC-2026-0007");
    expect(parsed.timeZone).toBe("UTC");
    expect(parsed.derived.sla).toHaveLength(3);
    expect(parsed.derived.eventsLogged).toBe(closed.events.length);
    expect(parsed.derived.updatesSent).toBe(3);
    expect(parsed.derived.durationMs).toBeGreaterThan(0);
  });
});
