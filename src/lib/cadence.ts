import type { MajorIncident } from "../data/schema";
import { MINUTE_MS, toMs } from "./time";

/** The countdown enters the warning state with five minutes to go. */
export const WARNING_THRESHOLD_MS = 5 * MINUTE_MS;

export type CadenceState = "ok" | "warning" | "overdue" | "closed";

export interface CadenceInfo {
  intervalMinutes: number;
  dueAt: string;
  remainingMs: number;
  state: CadenceState;
  closed: boolean;
}

export function cadenceIntervalMinutes(incident: MajorIncident): number {
  const configured = incident.priority === "P1" ? incident.cadence.p1Minutes : incident.cadence.p2Minutes;
  return Number.isFinite(configured) && configured > 0 ? configured : 30;
}

/**
 * The cadence anchor is the later of declaration, the last update sent and the
 * last priority change, so a priority change mid-incident restarts the clock.
 */
export function nextUpdateDueAt(incident: MajorIncident): number {
  const anchor = Math.max(toMs(incident.cadenceAnchorAt), toMs(incident.declaredAt));
  return anchor + cadenceIntervalMinutes(incident) * MINUTE_MS;
}

export function cadenceInfo(incident: MajorIncident, now: number = Date.now()): CadenceInfo {
  const due = nextUpdateDueAt(incident);
  const remainingMs = due - now;
  const closed = incident.phase === "Closed";
  let state: CadenceState;
  if (closed) state = "closed";
  else if (remainingMs < 0) state = "overdue";
  else if (remainingMs <= WARNING_THRESHOLD_MS) state = "warning";
  else state = "ok";
  return {
    intervalMinutes: cadenceIntervalMinutes(incident),
    dueAt: new Date(due).toISOString(),
    remainingMs,
    state,
    closed,
  };
}

/** Milliseconds between declaration and close (or now for an open incident). */
export function incidentDurationMs(incident: MajorIncident, now: number = Date.now()): number {
  const end = incident.closedAt ? toMs(incident.closedAt) : now;
  return Math.max(0, end - toMs(incident.declaredAt));
}
