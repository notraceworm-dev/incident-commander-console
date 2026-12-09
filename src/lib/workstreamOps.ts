import type { MajorIncident, WorkstreamStatus } from "../data/schema";
import { appendEvent, createEvent } from "./events";
import { createId } from "./id";
import { sanitizeLine, sanitizeText } from "./text";

function commit(incident: MajorIncident, event: ReturnType<typeof createEvent>): MajorIncident {
  return appendEvent(incident, event);
}

export function addWorkstream(
  incident: MajorIncident,
  input: { name: string; owner: string },
  author: string,
  at: string,
): MajorIncident {
  const name = sanitizeLine(input.name, 120);
  if (!name) throw new Error("A workstream needs a name");
  const workstream = {
    id: createId("ws"),
    name,
    owner: sanitizeLine(input.owner, 120),
    status: "not_started" as WorkstreamStatus,
    note: "",
    updatedAt: new Date(at).toISOString(),
  };
  return commit(
    { ...incident, workstreams: [...incident.workstreams, workstream] },
    createEvent("workstream_update", `Workstream added: ${name}`, author, at),
  );
}

export interface WorkstreamPatch {
  name?: string;
  owner?: string;
  status?: WorkstreamStatus;
  note?: string;
}

export function updateWorkstream(
  incident: MajorIncident,
  workstreamId: string,
  patch: WorkstreamPatch,
  author: string,
  at: string,
): MajorIncident {
  const existing = incident.workstreams.find((workstream) => workstream.id === workstreamId);
  if (!existing) throw new Error(`Unknown workstream: ${workstreamId}`);
  const updated = {
    ...existing,
    ...(patch.name !== undefined ? { name: sanitizeLine(patch.name, 120) || existing.name } : {}),
    ...(patch.owner !== undefined ? { owner: sanitizeLine(patch.owner, 120) } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.note !== undefined ? { note: sanitizeText(patch.note, 4000) } : {}),
    updatedAt: new Date(at).toISOString(),
  };
  return commit(
    {
      ...incident,
      workstreams: incident.workstreams.map((workstream) => (workstream.id === workstreamId ? updated : workstream)),
    },
    createEvent(
      "workstream_update",
      `${updated.name}: ${patch.status ? `status ${patch.status.replace("_", " ")}` : "details updated"}${
        updated.note ? ` — ${updated.note}` : ""
      }`,
      author,
      at,
    ),
  );
}
