import type { ActionKind, ActionPriority, ActionStatus, MajorIncident } from "../data/schema";
import { appendEvent, createEvent } from "./events";
import { createId } from "./id";
import { sanitizeLine } from "./text";

function commit(incident: MajorIncident, event: ReturnType<typeof createEvent>): MajorIncident {
  return appendEvent(incident, event);
}

export function addAction(
  incident: MajorIncident,
  input: {
    title: string;
    owner: string;
    workstreamId: string | null;
    priority: ActionPriority;
    dueAt: string;
    kind?: ActionKind;
  },
  author: string,
  at: string,
): MajorIncident {
  const title = sanitizeLine(input.title, 200);
  if (!title) throw new Error("An action needs a title");
  const kind = input.kind ?? "action";
  const action = {
    id: createId(kind === "decision" ? "dec" : "act"),
    title,
    owner: sanitizeLine(input.owner, 120),
    workstreamId: input.workstreamId,
    priority: input.priority,
    kind,
    dueAt: new Date(input.dueAt).toISOString(),
    status: "open" as ActionStatus,
    createdAt: new Date(at).toISOString(),
    completedAt: null,
  };
  return commit(
    { ...incident, actions: [...incident.actions, action] },
    createEvent(
      "action_add",
      `${kind === "decision" ? "Decision needed" : "Action"} added: ${title} (owner ${action.owner || "unassigned"})`,
      author,
      at,
    ),
  );
}

export function setActionStatus(
  incident: MajorIncident,
  actionId: string,
  status: ActionStatus,
  author: string,
  at: string,
): MajorIncident {
  const existing = incident.actions.find((action) => action.id === actionId);
  if (!existing) throw new Error(`Unknown action: ${actionId}`);
  const actions = incident.actions.map((action) =>
    action.id === actionId
      ? { ...action, status, completedAt: status === "done" ? new Date(at).toISOString() : null }
      : action,
  );
  return commit(
    { ...incident, actions },
    createEvent(
      "action_update",
      `${existing.kind === "decision" ? "Decision needed" : "Action"} "${existing.title}" marked ${status.replace("_", " ")}`,
      author,
      at,
    ),
  );
}
