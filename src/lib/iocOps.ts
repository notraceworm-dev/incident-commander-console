import type { Ioc, IocType, MajorIncident } from "../data/schema";
import { appendEvent, createEvent } from "./events";
import { createId } from "./id";
import { sanitizeLine } from "./text";

function commit(incident: MajorIncident, event: ReturnType<typeof createEvent>): MajorIncident {
  return appendEvent(incident, event);
}

export function addIoc(
  incident: MajorIncident,
  input: { type: IocType; value: string; note: string },
  author: string,
  at: string,
): MajorIncident {
  const value = sanitizeLine(input.value, 500);
  if (!value) throw new Error("An IOC needs a value");
  const ioc: Ioc = {
    id: createId("ioc"),
    type: input.type,
    value,
    note: sanitizeLine(input.note, 500),
  };
  return commit(
    { ...incident, iocs: [...incident.iocs, ioc] },
    createEvent("ioc_update", `IOC added: ${value}${ioc.note ? ` — ${ioc.note}` : ""}`, author, at),
  );
}

export function removeIoc(incident: MajorIncident, iocId: string, author: string, at: string): MajorIncident {
  const existing = incident.iocs.find((ioc) => ioc.id === iocId);
  if (!existing) throw new Error(`Unknown IOC: ${iocId}`);
  return commit(
    { ...incident, iocs: incident.iocs.filter((ioc) => ioc.id !== iocId) },
    createEvent("ioc_update", `IOC removed: ${existing.value}`, author, at),
  );
}
