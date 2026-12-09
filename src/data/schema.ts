import { z } from "zod";

/** All timestamps are stored as ISO-8601 UTC strings. */
const isoDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), { message: "Expected an ISO timestamp" });

export const SCHEMA_VERSION = 1;

export const Priority = z.enum(["P1", "P2"]);
export type Priority = z.infer<typeof Priority>;

export const Phase = z.enum([
  "Declared",
  "Investigating",
  "Contained",
  "Eradicating",
  "Recovering",
  "Monitoring",
  "Closed",
]);
export type Phase = z.infer<typeof Phase>;

export const PHASE_ORDER: Phase[] = [
  "Declared",
  "Investigating",
  "Contained",
  "Eradicating",
  "Recovering",
  "Monitoring",
  "Closed",
];

export const RoleKind = z.enum([
  "incident_commander",
  "technical_lead",
  "comms_lead",
  "scribe",
  "client_contact",
  "legal_privacy",
  "exec_sponsor",
]);
export type RoleKind = z.infer<typeof RoleKind>;

export const ROLE_LABELS: Record<RoleKind, string> = {
  incident_commander: "Incident commander",
  technical_lead: "Technical lead",
  comms_lead: "Communications lead",
  scribe: "Scribe",
  client_contact: "Client contact",
  legal_privacy: "Legal / Privacy",
  exec_sponsor: "Executive sponsor",
};

export const WorkstreamStatus = z.enum(["not_started", "in_progress", "blocked", "done"]);
export type WorkstreamStatus = z.infer<typeof WorkstreamStatus>;

export const WORKSTREAM_LABELS: Record<WorkstreamStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  blocked: "Blocked",
  done: "Done",
};

export const ActionPriority = z.enum(["high", "medium", "low"]);
export type ActionPriority = z.infer<typeof ActionPriority>;

export const ActionKind = z.enum(["action", "decision"]);
export type ActionKind = z.infer<typeof ActionKind>;

export const ACTION_KIND_LABELS: Record<ActionKind, string> = {
  action: "Action",
  decision: "Decision needed",
};

export const ActionStatus = z.enum(["open", "in_progress", "done"]);
export type ActionStatus = z.infer<typeof ActionStatus>;

export const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Done",
};

export const UpdateType = z.enum(["initial", "periodic", "major", "containment", "resolution"]);
export type UpdateType = z.infer<typeof UpdateType>;

export const UPDATE_TYPE_LABELS: Record<UpdateType, string> = {
  initial: "Initial notification",
  periodic: "Periodic update",
  major: "Major development",
  containment: "Containment achieved",
  resolution: "Resolution / closure",
};

export const Audience = z.enum(["technical", "management", "executive", "client"]);
export type Audience = z.infer<typeof Audience>;

export const AUDIENCE_LABELS: Record<Audience, string> = {
  technical: "Technical team",
  management: "Management",
  executive: "Executive / CISO",
  client: "Client",
};

export const EventType = z.enum([
  "declared",
  "phase_change",
  "priority_change",
  "role_update",
  "workstream_update",
  "action_add",
  "action_update",
  "decision",
  "update_sent",
  "summary",
  "ioc_update",
  "closed",
  "note",
]);
export type EventType = z.infer<typeof EventType>;

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  declared: "Declared",
  phase_change: "Phase",
  priority_change: "Priority",
  role_update: "Role",
  workstream_update: "Workstream",
  action_add: "Action added",
  action_update: "Action",
  decision: "Decision",
  update_sent: "Update sent",
  summary: "Summary",
  ioc_update: "IOC",
  closed: "Closed",
  note: "Note",
};

const shortText = z.string().max(4000);
const lineText = z.string().max(400);

export const RoleSchema = z.object({
  kind: RoleKind,
  person: lineText,
  contact: lineText,
  assignedAt: isoDate.nullable(),
});
export type Role = z.infer<typeof RoleSchema>;

export const WorkstreamSchema = z.object({
  id: z.string().min(1).max(80),
  name: lineText,
  owner: lineText,
  status: WorkstreamStatus,
  note: shortText,
  updatedAt: isoDate,
});
export type Workstream = z.infer<typeof WorkstreamSchema>;

export const IocType = z.enum(["ip", "domain", "url", "hash", "other"]);
export type IocType = z.infer<typeof IocType>;

export const IOC_TYPE_LABELS: Record<IocType, string> = {
  ip: "IP address",
  domain: "Domain",
  url: "URL",
  hash: "Hash",
  other: "Other",
};

export const IocSchema = z.object({
  id: z.string().min(1).max(80),
  type: IocType,
  value: z.string().min(1).max(500),
  note: z.string().max(500),
});
export type Ioc = z.infer<typeof IocSchema>;

export const ActionSchema = z.object({
  id: z.string().min(1).max(80),
  title: lineText,
  owner: lineText,
  workstreamId: z.string().max(80).nullable(),
  priority: ActionPriority,
  kind: ActionKind.default("action"),
  dueAt: isoDate,
  status: ActionStatus,
  createdAt: isoDate,
  completedAt: isoDate.nullable(),
});
export type IncidentAction = z.infer<typeof ActionSchema>;

export const DecisionSchema = z.object({
  id: z.string().min(1).max(80),
  at: isoDate,
  decision: shortText,
  madeBy: lineText,
  rationale: shortText,
});
export type Decision = z.infer<typeof DecisionSchema>;

export const EventSchema = z.object({
  id: z.string().min(1).max(80),
  at: isoDate,
  type: EventType,
  author: lineText,
  message: shortText,
});
export type IncidentEvent = z.infer<typeof EventSchema>;

export const SentUpdateSchema = z.object({
  id: z.string().min(1).max(80),
  at: isoDate,
  type: UpdateType,
  audience: Audience,
  text: z.string().max(20000),
});
export type SentUpdate = z.infer<typeof SentUpdateSchema>;

export const CadenceSchema = z.object({
  p1Minutes: z.number().int().min(1).max(1440),
  p2Minutes: z.number().int().min(1).max(1440),
});
export type Cadence = z.infer<typeof CadenceSchema>;

export const SlaTargetsSchema = z.object({
  acknowledgeMinutes: z.number().int().min(1).max(1440),
  notifyClientMinutes: z.number().int().min(1).max(1440),
  firstUpdateMinutes: z.number().int().min(1).max(1440),
});
export type SlaTargets = z.infer<typeof SlaTargetsSchema>;

export const BridgeSchema = z.object({
  callLink: lineText,
  dialIn: lineText,
  chatChannel: lineText,
});
export type Bridge = z.infer<typeof BridgeSchema>;

export const IncidentSchema = z.object({
  id: z.string().min(1).max(80),
  caseNumber: lineText,
  title: lineText,
  client: lineText,
  priority: Priority,
  phase: Phase,
  declaredAt: isoDate,
  summary: shortText,
  hypothesis: shortText,
  impact: shortText,
  bridge: BridgeSchema,
  roles: z.array(RoleSchema).max(20),
  iocs: z.array(IocSchema).max(100).default([]),
  workstreams: z.array(WorkstreamSchema).max(50),
  actions: z.array(ActionSchema).max(500),
  decisions: z.array(DecisionSchema).max(500),
  updates: z.array(SentUpdateSchema).max(500),
  events: z.array(EventSchema).max(5000),
  cadence: CadenceSchema,
  sla: SlaTargetsSchema,
  /** Anchor for the next-update cadence: declaredAt, last update sent, or last priority change. */
  cadenceAnchorAt: isoDate,
  closedAt: isoDate.nullable(),
  updatedAt: isoDate,
});
export type MajorIncident = z.infer<typeof IncidentSchema>;

export const StoreSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  incidents: z.array(IncidentSchema).max(200),
});
export type IncidentStore = z.infer<typeof StoreSchema>;
