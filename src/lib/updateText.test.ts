import { describe, expect, it } from "vitest";
import { generateUpdate } from "./updateText";
import type { Audience, UpdateType } from "../data/schema";
import { AUDIENCE_LABELS, UPDATE_TYPE_LABELS } from "../data/schema";
import { formatDateTime } from "./time";
import { cadenceInfo } from "./cadence";
import { FIXED_NOW, freshIncidentFixture, sampleIncidentFixture } from "../test/fixtures/incident";

const TYPES: UpdateType[] = ["initial", "periodic", "major", "containment", "resolution"];
const AUDIENCES: Audience[] = ["technical", "management", "executive", "client"];
const opts = { timeZone: "UTC" };
const sample = sampleIncidentFixture();
const purge = sample.actions.find((action) => action.title.startsWith("Purge"))!;
const mailbox = sample.actions.find((action) => action.title.startsWith("Review inbox"))!;

function contactLine(text: string): string {
  const line = text.split("\n").find((row) => row.includes("Client contact") || row.includes("Incident commander"));
  expect(line).toBeDefined();
  return line ?? "";
}

describe("generateUpdate", () => {
  it("generates a non-empty update for every type and audience", () => {
    for (const type of TYPES) {
      for (const audience of AUDIENCES) {
        const text = generateUpdate(sample, type, audience, FIXED_NOW, opts);
        expect(text.length).toBeGreaterThan(200);
        expect(text).toContain("INC-2026-0007");
        expect(text).toContain(UPDATE_TYPE_LABELS[type]);
        expect(text).toContain(AUDIENCE_LABELS[audience]);
        expect(text).toContain("NEXT UPDATE");
        expect(text.endsWith("\n")).toBe(true);
      }
    }
  });

  it("keeps contact details usable in every audience", () => {
    for (const audience of AUDIENCES) {
      const text = generateUpdate(sample, "periodic", audience, FIXED_NOW, opts);
      const line = contactLine(text);
      expect(line).toMatch(/[\w.+-]+@example\.com/);
      expect(line).not.toContain("[.]");
    }
  });

  it("never defangs internal addresses, and defangs explicitly-marked IOCs in prose", () => {
    for (const audience of AUDIENCES) {
      const text = generateUpdate(sample, "periodic", audience, FIXED_NOW, opts);
      expect(text).toContain("10.20.14.77");
      expect(text).not.toContain("10[.]20[.]14[.]77");
      expect(text).toContain("203[.]0[.]113[.]45");
      expect(text).toContain("cdn-sync[.]example[.]net");
      expect(text).not.toContain("203.0.113.45");
    }
  });

  it("treats overdue actions correctly for technical and management", () => {
    for (const audience of ["technical", "management"] as const) {
      const text = generateUpdate(sample, "periodic", audience, FIXED_NOW, opts);
      expect(text).toContain("OVERDUE");
      expect(text).toContain(formatDateTime(purge.dueAt, "UTC"));
      expect(text).toContain(formatDateTime(mailbox.dueAt, "UTC"));
      expect(text.indexOf("OVERDUE")).toBeLessThan(text.indexOf("Collect EDR telemetry"));
      expect(text).not.toMatch(/\bin \d|overdue by|Elapsed:|\(\d+ min\)/);
    }
  });

  it("groups overdue client actions without any past target time", () => {
    const text = generateUpdate(sample, "periodic", "client", FIXED_NOW, opts);
    expect(text).toContain("In progress (taking longer than planned):");
    expect(text).toContain(purge.title);
    expect(text).toContain(mailbox.title);
    expect(text).not.toContain("OVERDUE");
    expect(text).not.toContain(formatDateTime(purge.dueAt, "UTC"));
    expect(text).not.toContain(formatDateTime(mailbox.dueAt, "UTC"));
    expect(text).not.toContain("NEXT STEPS");
    expect(text.split("WHAT HAPPENS NEXT")).toHaveLength(2);
  });

  it("gives executives decisions instead of a task list", () => {
    const text = generateUpdate(sample, "periodic", "executive", FIXED_NOW, opts);
    for (const heading of [
      "SITUATION",
      "BUSINESS IMPACT",
      "WHAT HAS BEEN CONTAINED",
      "TOP RISKS",
      "DECISIONS NEEDED FROM THE EXECUTIVE",
      "NEXT UPDATE",
    ]) {
      expect(text).toContain(heading);
    }
    const decisions = sample.actions.filter((action) => action.kind === "decision");
    expect(decisions).toHaveLength(2);
    for (const decision of decisions) {
      expect(text).toContain(decision.title);
      expect(text).toContain(formatDateTime(decision.dueAt, "UTC"));
    }
    expect(text).not.toContain("Open actions");
    expect(text).not.toContain("ACTIONS IN PROGRESS");
    expect(text).not.toContain("Collect EDR telemetry");
    expect(text).not.toContain("CURRENT HYPOTHESIS");
  });

  it("uses only absolute times in the next-update line", () => {
    const cadence = cadenceInfo(sample, FIXED_NOW);
    for (const audience of AUDIENCES) {
      const text = generateUpdate(sample, "periodic", audience, FIXED_NOW, opts);
      expect(text).toContain(`Next update due ${formatDateTime(cadence.dueAt, "UTC")}.`);
      expect(text).not.toMatch(/\(in \d|overdue by|Elapsed:/);
    }
  });

  it("does not show a past update time to the client or executive", () => {
    const late = FIXED_NOW + 60 * 60_000;
    for (const audience of ["client", "executive"] as const) {
      const text = generateUpdate(sample, "periodic", audience, late, opts);
      expect(text).toContain("The next update is in preparation.");
      expect(text).not.toContain(cadenceInfo(sample, late).dueAt.slice(11, 16));
    }
    const technical = generateUpdate(sample, "periodic", "technical", late, opts);
    expect(technical).toContain("has not been sent yet");
  });

  it("handles an empty incident with sensible defaults", () => {
    const fresh = { ...freshIncidentFixture(), summary: "", impact: "", workstreams: [], actions: [] };
    const text = generateUpdate(fresh, "initial", "technical", Date.parse(fresh.declaredAt), opts);
    expect(text).toContain("No verified summary recorded yet");
    expect(text).toContain("Impact is still being assessed");
    expect(text).toContain("None recorded");
    expect(text).toContain("No open actions");
  });

  it("stops the cadence line when the incident is closed", () => {
    const closed = { ...sample, phase: "Closed" as const, closedAt: new Date(FIXED_NOW).toISOString() };
    expect(generateUpdate(closed, "resolution", "client", FIXED_NOW, opts)).toContain(
      "No further updates are scheduled",
    );
  });

  it("adds containment evidence and SLA results where relevant", () => {
    expect(generateUpdate(sample, "containment", "management", FIXED_NOW, opts)).toContain("CONTAINMENT EVIDENCE");
    expect(generateUpdate(sample, "resolution", "management", FIXED_NOW, opts)).toContain("SLA RESULTS");
    const noneDone = { ...sample, workstreams: sample.workstreams.map((item) => ({ ...item, status: "in_progress" as const })) };
    expect(generateUpdate(noneDone, "containment", "management", FIXED_NOW, opts)).toContain("being confirmed");
  });

  it("handles an executive incident with no pending decisions or risks", () => {
    const fresh = freshIncidentFixture();
    const text = generateUpdate(fresh, "initial", "executive", Date.parse(fresh.declaredAt), opts);
    expect(text).toContain("No executive decisions are pending");
    expect(text).toContain("Containment is still in progress");
    expect(text).toContain("Containment is not yet confirmed");
    const calm = { ...fresh, phase: "Contained" as const };
    expect(generateUpdate(calm, "initial", "executive", Date.parse(fresh.declaredAt), opts)).toContain(
      "No material residual risk recorded",
    );
  });

  it("tells the client when there are no open actions", () => {
    const fresh = freshIncidentFixture();
    expect(generateUpdate(fresh, "periodic", "client", Date.parse(fresh.declaredAt), opts)).toContain(
      "No open actions; the team is monitoring",
    );
  });

  it("marks an executive decision deadline as passed", () => {
    const late = FIXED_NOW + 2 * 60 * 60_000;
    const text = generateUpdate(sample, "periodic", "executive", late, opts);
    expect(text).toContain("has passed");
  });

  it("omits the bridge from an initial technical update", () => {
    const text = generateUpdate(sample, "initial", "technical", FIXED_NOW, opts);
    expect(text).not.toContain("BRIDGE");
  });

  it("snapshots every type for the technical team", () => {
    for (const type of TYPES) {
      expect(generateUpdate(sample, type, "technical", FIXED_NOW, opts)).toMatchSnapshot(type);
    }
  });

  it("snapshots every audience for a periodic update", () => {
    for (const audience of AUDIENCES) {
      expect(generateUpdate(sample, "periodic", audience, FIXED_NOW, opts)).toMatchSnapshot(audience);
    }
  });
});
