import type {
  Audience,
  Bridge,
  Cadence,
  MajorIncident,
  Phase,
  Priority,
  RoleKind,
  SlaTargets,
  UpdateType,
} from "../data/schema";
import { UPDATE_TYPE_LABELS, AUDIENCE_LABELS, PHASE_ORDER } from "../data/schema";
import { appendEvent, createEvent } from "./events";
import { createId } from "./id";
import { sanitizeLine, sanitizeText } from "./text";

export interface DeclareInput {
  title: string;
  client: string;
  priority: Priority;
  commander: string;
  summary: string;
  impact?: string;
  hypothesis?: string;
  caseNumber?: string;
  now?: string;
}

export const DEFAULT_CADENCE: Cadence = { p1Minutes: 30, p2Minutes: 60 };
export const DEFAULT_SLA: SlaTargets = { acknowledgeMinutes: 15, notifyClientMinutes: 60, firstUpdateMinutes: 30 };

const ROLE_KINDS: RoleKind[] = [
  "incident_commander",
  "technical_lead",
  "comms_lead",
  "scribe",
  "client_contact",
  "legal_privacy",
  "exec_sponsor",
];

export function makeCaseNumber(now: string, ordinal: number): string {
  const date = new Date(now);
  const year = date.getUTCFullYear();
  return `INC-${year}-${String(Math.max(1, ordinal)).padStart(3, "0")}`;
}

export function createIncident(input: DeclareInput, ordinal = 1): MajorIncident {
  const now = new Date(input.now ?? Date.now()).toISOString();
  const title = sanitizeLine(input.title, 200) || "Untitled incident";
  const client = sanitizeLine(input.client, 120) || "Unknown client";
  const commander = sanitizeLine(input.commander, 120) || "Unassigned";
  const incident: MajorIncident = {
    id: createId("inc"),
    caseNumber: sanitizeLine(input.caseNumber ?? makeCaseNumber(now, ordinal), 40),
    title,
    client,
    priority: input.priority,
    phase: "Declared",
    declaredAt: now,
    summary: sanitizeText(input.summary ?? "", 4000),
    hypothesis: sanitizeText(input.hypothesis ?? "", 4000),
    impact: sanitizeText(input.impact ?? "", 4000),
    bridge: { callLink: "", dialIn: "", chatChannel: "" },
    roles: ROLE_KINDS.map((kind) => ({
      kind,
      person: kind === "incident_commander" ? commander : "",
      contact: "",
      assignedAt: kind === "incident_commander" ? now : null,
    })),
    iocs: [],
    workstreams: [],
    actions: [],
    decisions: [],
    updates: [],
    events: [],
    cadence: { ...DEFAULT_CADENCE },
    sla: { ...DEFAULT_SLA },
    cadenceAnchorAt: now,
    closedAt: null,
    updatedAt: now,
  };
  return appendEvent(
    incident,
    createEvent("declared", `Incident declared as ${input.priority} by ${commander}.`, commander, now),
  );
}

function commit(incident: MajorIncident, event: ReturnType<typeof createEvent>): MajorIncident {
  return appendEvent(incident, event);
}

export function changePhase(
  incident: MajorIncident,
  phase: Phase,
  reason: string,
  author: string,
  at: string,
): MajorIncident {
  const why = sanitizeLine(reason, 500);
  if (!why) throw new Error("A reason is required to change the phase");
  if (phase === incident.phase) return incident;
  const next: MajorIncident = {
    ...incident,
    phase,
    closedAt: phase === "Closed" ? new Date(at).toISOString() : incident.closedAt,
  };
  return commit(
    next,
    createEvent("phase_change", `Phase changed from ${incident.phase} to ${phase} — ${why}`, author, at),
  );
}

export function changePriority(
  incident: MajorIncident,
  priority: Priority,
  reason: string,
  author: string,
  at: string,
): MajorIncident {
  const why = sanitizeLine(reason, 500);
  if (!why) throw new Error("A reason is required to change the priority");
  if (priority === incident.priority) return incident;
  const next: MajorIncident = {
    ...incident,
    priority,
    cadenceAnchorAt: new Date(at).toISOString(),
    sla: incident.sla,
  };
  return commit(
    next,
    createEvent("priority_change", `Priority changed from ${incident.priority} to ${priority} — ${why}`, author, at),
  );
}

export type EditableField = "summary" | "hypothesis" | "impact";

const FIELD_LABELS: Record<EditableField, string> = {
  summary: "Summary",
  hypothesis: "Hypothesis",
  impact: "Impact",
};

export function updateIncidentField(
  incident: MajorIncident,
  field: EditableField,
  value: string,
  author: string,
  at: string,
): MajorIncident {
  const clean = sanitizeText(value, 4000);
  if (incident[field] === clean) return incident;
  return commit(
    { ...incident, [field]: clean },
    createEvent("summary", `${FIELD_LABELS[field]} updated.`, author, at),
  );
}

export function updateBridge(incident: MajorIncident, bridge: Bridge, author: string, at: string): MajorIncident {
  const clean: Bridge = {
    callLink: sanitizeLine(bridge.callLink, 400),
    dialIn: sanitizeLine(bridge.dialIn, 200),
    chatChannel: sanitizeLine(bridge.chatChannel, 200),
  };
  return commit({ ...incident, bridge: clean }, createEvent("note", "Bridge details updated.", author, at));
}

export function updateSettings(
  incident: MajorIncident,
  settings: { cadence: Cadence; sla: SlaTargets },
  author: string,
  at: string,
): MajorIncident {
  return commit(
    { ...incident, cadence: settings.cadence, sla: settings.sla },
    createEvent(
      "note",
      `Settings updated: cadence P1 ${settings.cadence.p1Minutes}m / P2 ${settings.cadence.p2Minutes}m; ` +
        `SLA ack ${settings.sla.acknowledgeMinutes}m, client ${settings.sla.notifyClientMinutes}m, ` +
        `first update ${settings.sla.firstUpdateMinutes}m.`,
      author,
      at,
    ),
  );
}

export function markUpdateSent(
  incident: MajorIncident,
  input: { type: UpdateType; audience: Audience; text: string },
  author: string,
  at: string,
): MajorIncident {
  const text = sanitizeText(input.text, 20000).trim();
  if (!text) throw new Error("An update needs text");
  const entry = {
    id: createId("upd"),
    at: new Date(at).toISOString(),
    type: input.type,
    audience: input.audience,
    text,
  };
  return commit(
    { ...incident, updates: [...incident.updates, entry], cadenceAnchorAt: new Date(at).toISOString() },
    createEvent(
      "update_sent",
      `${UPDATE_TYPE_LABELS[input.type]} sent to ${AUDIENCE_LABELS[input.audience]}.`,
      author,
      at,
    ),
  );
}

export function closeIncident(
  incident: MajorIncident,
  author: string,
  at: string,
  reason = "Incident resolved and monitored to closure.",
): MajorIncident {
  if (incident.phase === "Closed") return incident;
  const next: MajorIncident = {
    ...incident,
    phase: "Closed",
    closedAt: new Date(at).toISOString(),
  };
  return commit(
    next,
    createEvent("closed", `Incident closed from ${incident.phase} — ${sanitizeLine(reason, 500)}`, author, at),
  );
}

export function reopenIncident(incident: MajorIncident, author: string, at: string): MajorIncident {
  if (incident.phase !== "Closed") return incident;
  const next: MajorIncident = {
    ...incident,
    phase: "Monitoring",
    closedAt: null,
    cadenceAnchorAt: new Date(at).toISOString(),
  };
  return commit(next, createEvent("phase_change", "Incident reopened from Closed to Monitoring.", author, at));
}

export function addNote(
  incident: MajorIncident,
  text: string,
  author: string,
  at: string,
): MajorIncident {
  const message = sanitizeText(text, 4000).trim();
  if (!message) throw new Error("A note needs text");
  return commit(incident, createEvent("note", message, author, at));
}

export function phaseIndex(phase: Phase): number {
  return PHASE_ORDER.indexOf(phase);
}

/* Domain operations live in focused modules and are re-exported for callers. */
export { addAction, setActionStatus } from "./actionOps";
export { addWorkstream, updateWorkstream, type WorkstreamPatch } from "./workstreamOps";
export { addDecision, updateRole } from "./peopleOps";
export { addIoc, removeIoc } from "./iocOps";
