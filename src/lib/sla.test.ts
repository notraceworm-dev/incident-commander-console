import { describe, expect, it } from "vitest";
import { slaCounts, slaResults } from "./sla";
import { changePhase, markUpdateSent } from "./incidentOps";
import { FIXED_NOW, freshIncidentFixture, sampleIncidentFixture } from "../test/fixtures/incident";

describe("slaResults", () => {
  it("meets all three targets for the sample incident", () => {
    const results = slaResults(sampleIncidentFixture(), FIXED_NOW);
    expect(results).toHaveLength(3);
    expect(results.map((result) => result.key)).toEqual(["acknowledge", "notify_client", "first_update"]);
    expect(results.every((result) => result.status === "met")).toBe(true);
  });

  it("starts pending for a fresh incident", () => {
    const fresh = freshIncidentFixture();
    const results = slaResults(fresh, Date.parse(fresh.declaredAt) + 60_000);
    expect(results.every((result) => result.status === "pending")).toBe(true);
    expect(results[0].remainingMs).toBe(14 * 60_000);
  });

  it("marks targets missed once their window closes with no evidence", () => {
    const fresh = freshIncidentFixture();
    const now = Date.parse(fresh.declaredAt) + 61 * 60_000;
    const results = slaResults(fresh, now);
    expect(results.every((result) => result.status === "missed")).toBe(true);
    expect(results[0].evidenceAt).toBeNull();
  });

  it("counts a phase change as acknowledgement", () => {
    const fresh = freshIncidentFixture();
    const at = new Date(Date.parse(fresh.declaredAt) + 10 * 60_000).toISOString();
    const updated = changePhase(fresh, "Investigating", "Confirmed", "Alex Chen", at);
    const [ack] = slaResults(updated, Date.parse(fresh.declaredAt) + 20 * 60_000);
    expect(ack.status).toBe("met");
    expect(ack.evidenceAt).toBe(at);
  });

  it("records a missed acknowledgement when the first move is late", () => {
    const fresh = freshIncidentFixture();
    const at = new Date(Date.parse(fresh.declaredAt) + 20 * 60_000).toISOString();
    const updated = changePhase(fresh, "Investigating", "Confirmed", "Alex Chen", at);
    const [ack] = slaResults(updated, Date.parse(fresh.declaredAt) + 21 * 60_000);
    expect(ack.status).toBe("missed");
  });

  it("only counts client-audience updates for client notification", () => {
    const fresh = freshIncidentFixture();
    const at = new Date(Date.parse(fresh.declaredAt) + 5 * 60_000).toISOString();
    const internal = markUpdateSent(fresh, { type: "initial", audience: "technical", text: "internal" }, "Alex Chen", at);
    const before = slaResults(internal, Date.parse(fresh.declaredAt) + 6 * 60_000);
    const clientResult = before.find((result) => result.key === "notify_client");
    expect(clientResult?.status).toBe("pending");

    const withClient = markUpdateSent(internal, { type: "initial", audience: "client", text: "client" }, "Alex Chen", at);
    const after = slaResults(withClient, Date.parse(fresh.declaredAt) + 6 * 60_000);
    expect(after.find((result) => result.key === "notify_client")?.status).toBe("met");
  });

  it("treats unevidenced targets on a closed incident as missed", () => {
    const fresh = freshIncidentFixture();
    const closed = { ...fresh, phase: "Closed" as const, closedAt: new Date(Date.parse(fresh.declaredAt) + 2 * 60_000).toISOString() };
    const results = slaResults(closed, Date.parse(fresh.declaredAt) + 3 * 60_000);
    expect(results.every((result) => result.status === "missed")).toBe(true);
  });

  it("summarises counts", () => {
    const results = slaResults(sampleIncidentFixture(), FIXED_NOW);
    expect(slaCounts(results)).toEqual({ met: 3, missed: 0, pending: 0 });
  });
});
