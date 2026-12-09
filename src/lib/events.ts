import type { EventType, IncidentEvent, MajorIncident } from "../data/schema";
import { createId } from "./id";

/**
 * The event log is append-only: entries are frozen and only ever added to a new
 * incident object, never edited in place.
 */
export function createEvent(
  type: EventType,
  message: string,
  author: string,
  at: string,
  id: string = createId("evt"),
): IncidentEvent {
  return Object.freeze({
    id,
    at: new Date(at).toISOString(),
    type,
    author: author.trim() || "unknown",
    message,
  });
}

export function appendEvent(
  incident: MajorIncident,
  event: IncidentEvent,
): MajorIncident {
  const frozen = Object.isFrozen(event) ? event : Object.freeze(event);
  return {
    ...incident,
    events: [...incident.events, frozen],
    updatedAt: frozen.at,
  };
}

export function appendEvents(incident: MajorIncident, events: readonly IncidentEvent[]): MajorIncident {
  return events.reduce((current, event) => appendEvent(current, event), incident);
}
