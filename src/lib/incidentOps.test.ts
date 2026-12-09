import { describe, expect, it } from "vitest";
import {
  DEFAULT_CADENCE,
  DEFAULT_SLA,
  addAction,
  addDecision,
  addIoc,
  addNote,
  addWorkstream,
  changePhase,
  changePriority,
  closeIncident,
  createIncident,
  makeCaseNumber,
  markUpdateSent,
  phaseIndex,
  removeIoc,
  reopenIncident,
  setActionStatus,
  updateBridge,
  updateIncidentField,
  updateRole,
  updateSettings,
  updateWorkstream,
} from "./incidentOps";
import { FIXED_ISO } from "../test/fixtures/incident";

const later = "2026-12-09T10:30:00.000Z";
const author = "Priya Raman";

function base() {
  return createIncident(
    {
      title: "Ransomware precursor activity",
      client: "Contoso Health",
      priority: "P1",
      commander: "Priya Raman",
      summary: "Two file servers show renamed files.",
      now: FIXED_ISO,
    },
    3,
  );
}

describe("createIncident", () => {
  it("builds the full model with defaults", () => {
    const incident = base();
    expect(incident.caseNumber).toBe("INC-2026-003");
    expect(incident.phase).toBe("Declared");
    expect(incident.roles).toHaveLength(7);
    expect(incident.roles[0]).toMatchObject({ kind: "incident_commander", person: "Priya Raman", assignedAt: FIXED_ISO });
    expect(incident.roles.slice(1).every((role) => role.person === "")).toBe(true);
    expect(incident.cadence).toEqual(DEFAULT_CADENCE);
    expect(incident.sla).toEqual(DEFAULT_SLA);
    expect(incident.cadenceAnchorAt).toBe(FIXED_ISO);
    expect(incident.closedAt).toBeNull();
    expect(incident.events).toHaveLength(1);
    expect(incident.events[0].type).toBe("declared");
  });

  it("sanitises hostile input and falls back for empty required fields", () => {
    const incident = createIncident({
      title: "  <script>alert(1)</script>\u0000 ",
      client: "",
      priority: "P2",
      commander: "",
      summary: "a\r\nb",
      now: FIXED_ISO,
    });
    expect(incident.title).toBe("<script>alert(1)</script>");
    expect(incident.client).toBe("Unknown client");
    expect(incident.roles[0].person).toBe("Unassigned");
    expect(incident.summary).toBe("a\nb");
  });

  it("pads the case number", () => {
    expect(makeCaseNumber(FIXED_ISO, 1)).toBe("INC-2026-001");
    expect(makeCaseNumber(FIXED_ISO, 0)).toBe("INC-2026-001");
  });
});

describe("changePhase", () => {
  it("requires a reason", () => {
    expect(() => changePhase(base(), "Investigating", "  ", author, later)).toThrow(/reason/i);
  });

  it("logs the change and keeps the original immutable", () => {
    const incident = base();
    const updated = changePhase(incident, "Investigating", "Confirmed beacon traffic", author, later);
    expect(updated.phase).toBe("Investigating");
    expect(incident.phase).toBe("Declared");
    expect(updated.events.at(-1)).toMatchObject({ type: "phase_change", at: later });
    expect(updated.events.at(-1)?.message).toContain("Confirmed beacon traffic");
  });

  it("sets closedAt when moving to Closed", () => {
    const updated = changePhase(base(), "Closed", "Resolved", author, later);
    expect(updated.closedAt).toBe(later);
  });

  it("is a no-op for the current phase", () => {
    const incident = base();
    expect(changePhase(incident, "Declared", "again", author, later)).toBe(incident);
  });
});

describe("changePriority", () => {
  it("requires a reason and resets the cadence anchor", () => {
    const incident = changePhase(base(), "Investigating", "start", author, later);
    expect(() => changePriority(incident, "P2", "", author, later)).toThrow(/reason/i);
    const updated = changePriority(incident, "P2", "Impact narrowed to one team", author, later);
    expect(updated.priority).toBe("P2");
    expect(updated.cadenceAnchorAt).toBe(later);
    expect(updated.events.at(-1)?.type).toBe("priority_change");
  });

  it("is a no-op for the current priority", () => {
    const incident = base();
    expect(changePriority(incident, "P1", "same", author, later)).toBe(incident);
  });
});

describe("roles and workstreams", () => {
  it("updates a role and logs it", () => {
    const updated = updateRole(base(), "technical_lead", "Marcus Webb", "marcus@example.com", author, later);
    const role = updated.roles.find((item) => item.kind === "technical_lead");
    expect(role).toMatchObject({ person: "Marcus Webb", contact: "marcus@example.com", assignedAt: later });
    expect(updated.events.at(-1)?.type).toBe("role_update");
  });

  it("adds a workstream and rejects an empty name", () => {
    expect(() => addWorkstream(base(), { name: " ", owner: "x" }, author, later)).toThrow(/name/i);
    const updated = addWorkstream(base(), { name: "Endpoint containment", owner: "Marcus" }, author, later);
    expect(updated.workstreams).toHaveLength(1);
    expect(updated.workstreams[0].status).toBe("not_started");
  });

  it("updates workstream fields and timestamps", () => {
    const withWs = addWorkstream(base(), { name: "Identity", owner: "Dana" }, author, later);
    const id = withWs.workstreams[0].id;
    const updated = updateWorkstream(
      withWs,
      id,
      { status: "blocked", note: "Waiting for approval", owner: "Dana Ilyas" },
      author,
      "2026-12-09T11:00:00.000Z",
    );
    expect(updated.workstreams[0]).toMatchObject({
      status: "blocked",
      note: "Waiting for approval",
      owner: "Dana Ilyas",
      updatedAt: "2026-12-09T11:00:00.000Z",
    });
    expect(updated.events.at(-1)?.message).toContain("blocked");
  });

  it("ignores a blank workstream name on update and rejects unknown ids", () => {
    const withWs = addWorkstream(base(), { name: "Identity", owner: "Dana" }, author, later);
    const id = withWs.workstreams[0].id;
    const updated = updateWorkstream(withWs, id, { name: "  " }, author, later);
    expect(updated.workstreams[0].name).toBe("Identity");
    expect(() => updateWorkstream(withWs, "missing", { status: "done" }, author, later)).toThrow(/Unknown workstream/);
  });
});

describe("actions", () => {
  it("adds an action with an open status", () => {
    expect(() => addAction(base(), { title: "", owner: "a", workstreamId: null, priority: "high", dueAt: later }, author, later)).toThrow(
      /title/i,
    );
    const updated = addAction(
      base(),
      { title: "Isolate FIN-SRV-02", owner: "Marcus", workstreamId: null, priority: "high", dueAt: later },
      author,
      later,
    );
    expect(updated.actions[0]).toMatchObject({ status: "open", completedAt: null, priority: "high", kind: "action" });
    expect(updated.events.at(-1)?.type).toBe("action_add");
  });

  it("can add a decision-needed item for the executive", () => {
    const updated = addAction(
      base(),
      {
        title: "Approve notifying the cyber insurer",
        owner: "Aisha Khan",
        workstreamId: null,
        priority: "high",
        dueAt: later,
        kind: "decision",
      },
      author,
      later,
    );
    expect(updated.actions[0].kind).toBe("decision");
    expect(updated.events.at(-1)?.message).toContain("Decision needed added");
  });

  it("completes and reopens an action", () => {
    const withAction = addAction(
      base(),
      { title: "Isolate FIN-SRV-02", owner: "Marcus", workstreamId: null, priority: "high", dueAt: later },
      author,
      later,
    );
    const id = withAction.actions[0].id;
    const done = setActionStatus(withAction, id, "done", author, later);
    expect(done.actions[0].completedAt).toBe(later);
    const reopened = setActionStatus(done, id, "open", author, later);
    expect(reopened.actions[0].completedAt).toBeNull();
    expect(() => setActionStatus(done, "missing", "done", author, later)).toThrow(/Unknown action/);
  });
});

describe("decisions, notes and editable fields", () => {
  it("logs a decision and defaults the author", () => {
    expect(() => addDecision(base(), { decision: " ", madeBy: "x", rationale: "" }, author, later)).toThrow(/decision/i);
    const updated = addDecision(
      base(),
      { decision: "Isolate FIN-SRV-02", madeBy: "", rationale: "Lateral movement" },
      author,
      later,
    );
    expect(updated.decisions[0]).toMatchObject({ madeBy: author, rationale: "Lateral movement" });
    expect(updated.events.at(-1)?.type).toBe("decision");
  });

  it("updates an editable field once and sanitises it", () => {
    const incident = base();
    const updated = updateIncidentField(incident, "hypothesis", "Credential theft\u0000 suspected", author, later);
    expect(updated.hypothesis).toBe("Credential theft suspected");
    expect(updated.events.at(-1)?.message).toBe("Hypothesis updated.");
    expect(updateIncidentField(updated, "hypothesis", "Credential theft suspected", author, later)).toBe(updated);
  });

  it("updates bridge details and settings", () => {
    const bridged = updateBridge(
      base(),
      { callLink: " https://meet.example.com/x ", dialIn: " +1-555-0101 ", chatChannel: "#inc" },
      author,
      later,
    );
    expect(bridged.bridge.callLink).toBe("https://meet.example.com/x");
    expect(bridged.events.at(-1)?.type).toBe("note");

    const settings = updateSettings(
      base(),
      { cadence: { p1Minutes: 20, p2Minutes: 45 }, sla: { acknowledgeMinutes: 10, notifyClientMinutes: 30, firstUpdateMinutes: 20 } },
      author,
      later,
    );
    expect(settings.cadence.p1Minutes).toBe(20);
    expect(settings.events.at(-1)?.message).toContain("cadence P1 20m");
  });

  it("requires text for a note", () => {
    expect(() => addNote(base(), "   ", author, later)).toThrow(/note/i);
    expect(addNote(base(), "Bridge reissued", author, later).events.at(-1)?.message).toBe("Bridge reissued");
  });

  it("adds and removes known IOCs with events", () => {
    expect(() => addIoc(base(), { type: "ip", value: " ", note: "" }, author, later)).toThrow(/value/i);
    const withIoc = addIoc(
      base(),
      { type: "ip", value: " 203.0.113.45 ", note: "Beacon destination" },
      author,
      later,
    );
    expect(withIoc.iocs[0]).toMatchObject({ type: "ip", value: "203.0.113.45", note: "Beacon destination" });
    expect(withIoc.events.at(-1)?.type).toBe("ioc_update");
    const noNote = addIoc(withIoc, { type: "domain", value: "bad.example.net", note: "" }, author, later);
    expect(noNote.events.at(-1)?.message).toBe("IOC added: bad.example.net");
    const removed = removeIoc(withIoc, withIoc.iocs[0].id, author, later);
    expect(removed.iocs).toHaveLength(0);
    expect(removed.events.at(-1)?.message).toContain("IOC removed");
    expect(() => removeIoc(withIoc, "missing", author, later)).toThrow(/Unknown IOC/);
  });
});

describe("updates and closure", () => {
  it("marks an update sent, logs it and resets the cadence anchor", () => {
    expect(() => markUpdateSent(base(), { type: "periodic", audience: "client", text: "  " }, author, later)).toThrow(/text/i);
    const updated = markUpdateSent(base(), { type: "initial", audience: "management", text: " Update body " }, author, later);
    expect(updated.updates).toHaveLength(1);
    expect(updated.updates[0].text).toBe("Update body");
    expect(updated.cadenceAnchorAt).toBe(later);
    expect(updated.events.at(-1)?.message).toContain("Initial notification sent to Management");
  });

  it("closes and reopens", () => {
    const closed = closeIncident(base(), author, later);
    expect(closed.phase).toBe("Closed");
    expect(closed.closedAt).toBe(later);
    expect(closeIncident(closed, author, later)).toBe(closed);

    const reopened = reopenIncident(closed, author, "2026-12-09T12:00:00.000Z");
    expect(reopened.phase).toBe("Monitoring");
    expect(reopened.closedAt).toBeNull();
    expect(reopened.cadenceAnchorAt).toBe("2026-12-09T12:00:00.000Z");
    expect(reopenIncident(reopened, author, later)).toBe(reopened);
  });

  it("indexes phases in order", () => {
    expect(phaseIndex("Declared")).toBe(0);
    expect(phaseIndex("Closed")).toBe(6);
  });
});
