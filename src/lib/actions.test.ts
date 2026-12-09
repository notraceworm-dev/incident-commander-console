import { describe, expect, it } from "vitest";
import { actionCounts, actionTiming, isActionOverdue, sortActions } from "./actions";
import type { IncidentAction } from "../data/schema";
import { FIXED_NOW, sampleIncidentFixture } from "../test/fixtures/incident";

function action(overrides: Partial<IncidentAction>): IncidentAction {
  return {
    id: `act-${Math.random().toString(36).slice(2, 8)}`,
    title: "Sample action",
    owner: "Alex Chen",
    workstreamId: null,
    priority: "medium",
    kind: "action",
    dueAt: new Date(FIXED_NOW + 60 * 60_000).toISOString(),
    status: "open",
    createdAt: new Date(FIXED_NOW - 60 * 60_000).toISOString(),
    completedAt: null,
    ...overrides,
  };
}

describe("actionTiming", () => {
  it("classifies overdue, due soon, on time and done", () => {
    expect(actionTiming(action({ dueAt: new Date(FIXED_NOW - 1).toISOString() }), FIXED_NOW)).toBe("overdue");
    expect(actionTiming(action({ dueAt: new Date(FIXED_NOW + 5 * 60_000).toISOString() }), FIXED_NOW)).toBe("due_soon");
    expect(actionTiming(action({ dueAt: new Date(FIXED_NOW + 60 * 60_000).toISOString() }), FIXED_NOW)).toBe("on_time");
    expect(actionTiming(action({ status: "done" }), FIXED_NOW)).toBe("done");
  });

  it("never calls a done action overdue", () => {
    const done = action({ status: "done", dueAt: new Date(FIXED_NOW - 60_000).toISOString() });
    expect(isActionOverdue(done, FIXED_NOW)).toBe(false);
  });
});

describe("sortActions", () => {
  const overdueHigh = action({ id: "a", priority: "high", dueAt: new Date(FIXED_NOW - 10 * 60_000).toISOString() });
  const overdueLow = action({ id: "b", priority: "low", dueAt: new Date(FIXED_NOW - 20 * 60_000).toISOString() });
  const activeLate = action({ id: "c", priority: "high", dueAt: new Date(FIXED_NOW + 90 * 60_000).toISOString() });
  const done = action({ id: "d", status: "done", dueAt: new Date(FIXED_NOW - 5 * 60_000).toISOString() });

  it("puts overdue first and done last regardless of the sort key", () => {
    const sorted = sortActions([done, activeLate, overdueLow, overdueHigh], FIXED_NOW, "priority");
    expect(sorted.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("sorts by due time, priority, owner, status and creation", () => {
    expect(sortActions([activeLate, overdueLow, overdueHigh], FIXED_NOW, "due").map((i) => i.id)).toEqual(["b", "a", "c"]);
    expect(sortActions([overdueHigh, overdueLow], FIXED_NOW, "priority").map((i) => i.id)).toEqual(["a", "b"]);

    const byOwner = [
      action({ id: "o1", owner: "zoe" }),
      action({ id: "o2", owner: "Amy", status: "done" }),
      action({ id: "o3", owner: "amy" }),
    ];
    expect(sortActions(byOwner, FIXED_NOW, "owner").map((i) => i.id)).toEqual(["o3", "o1", "o2"]);

    const byStatus = [
      action({ id: "s1", status: "in_progress" }),
      action({ id: "s2", status: "open" }),
    ];
    expect(sortActions(byStatus, FIXED_NOW, "status").map((i) => i.id)).toEqual(["s2", "s1"]);

    const byCreated = [
      action({ id: "c1", createdAt: new Date(FIXED_NOW - 10_000).toISOString() }),
      action({ id: "c2", createdAt: new Date(FIXED_NOW - 1_000).toISOString() }),
    ];
    expect(sortActions(byCreated, FIXED_NOW, "created").map((i) => i.id)).toEqual(["c2", "c1"]);
  });

  it("does not mutate the input array", () => {
    const input = [done, activeLate, overdueHigh];
    const copy = [...input];
    sortActions(input, FIXED_NOW, "due");
    expect(input).toEqual(copy);
  });

  it("reports counts for the sample incident", () => {
    const sample = sampleIncidentFixture();
    const counts = actionCounts(sample.actions, FIXED_NOW);
    expect(counts.total).toBe(12);
    expect(counts.done).toBeGreaterThanOrEqual(2);
    expect(counts.overdue).toBeGreaterThan(0);
    expect(counts.open + counts.inProgress + counts.done).toBe(12);
  });
});
