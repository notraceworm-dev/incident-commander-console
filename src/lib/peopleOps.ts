import type { MajorIncident, RoleKind } from "../data/schema";
import { ROLE_LABELS } from "../data/schema";
import { appendEvent, createEvent } from "./events";
import { createId } from "./id";
import { sanitizeLine, sanitizeText } from "./text";

function commit(incident: MajorIncident, event: ReturnType<typeof createEvent>): MajorIncident {
  return appendEvent(incident, event);
}

export function updateRole(
  incident: MajorIncident,
  kind: RoleKind,
  person: string,
  contact: string,
  author: string,
  at: string,
): MajorIncident {
  const cleanPerson = sanitizeLine(person, 120);
  const cleanContact = sanitizeLine(contact, 200);
  const selfAssigned = !cleanPerson ? null : at;
  const roles = incident.roles.map((role) =>
    role.kind === kind
      ? { ...role, person: cleanPerson, contact: cleanContact, assignedAt: role.assignedAt ?? selfAssigned }
      : role,
  );
  return commit(
    { ...incident, roles },
    createEvent(
      "role_update",
      `${ROLE_LABELS[kind]}: ${cleanPerson || "unassigned"}${cleanContact ? ` (${cleanContact})` : ""}`,
      author,
      at,
    ),
  );
}

export function addDecision(
  incident: MajorIncident,
  input: { decision: string; madeBy: string; rationale: string },
  author: string,
  at: string,
): MajorIncident {
  const decision = sanitizeText(input.decision, 4000).trim();
  if (!decision) throw new Error("A decision needs text");
  const entry = {
    id: createId("dec"),
    at: new Date(at).toISOString(),
    decision,
    madeBy: sanitizeLine(input.madeBy, 120) || author,
    rationale: sanitizeText(input.rationale, 4000),
  };
  return commit(
    { ...incident, decisions: [...incident.decisions, entry] },
    createEvent("decision", `Decision: ${decision}${entry.rationale ? ` — ${entry.rationale}` : ""}`, entry.madeBy, at),
  );
}
