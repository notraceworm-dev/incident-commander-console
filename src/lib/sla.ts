import type { MajorIncident } from "../data/schema";
import { MINUTE_MS, toMs } from "./time";

export type SlaStatus = "met" | "missed" | "pending";
export type SlaKey = "acknowledge" | "notify_client" | "first_update";

export interface SlaResult {
  key: SlaKey;
  label: string;
  targetMinutes: number;
  dueAt: string;
  status: SlaStatus;
  /** When the target was satisfied, if it was. */
  evidenceAt: string | null;
  /** Time left while pending; negative when missed. */
  remainingMs: number;
}

const LABELS: Record<SlaKey, string> = {
  acknowledge: "Acknowledge",
  notify_client: "Notify client",
  first_update: "First update",
};

function earliest(values: readonly string[]): number | null {
  if (values.length === 0) return null;
  return Math.min(...values.map(toMs));
}

/** Acknowledge evidence: first move out of the Declared phase, or the first update sent. */
function acknowledgeEvidence(incident: MajorIncident): string | null {
  const phaseChanges = incident.events.filter((event) => event.type === "phase_change").map((event) => event.at);
  const updates = incident.updates.map((update) => update.at);
  const first = earliest([...phaseChanges, ...updates]);
  return first === null ? null : new Date(first).toISOString();
}

function clientNotifiedEvidence(incident: MajorIncident): string | null {
  const clientUpdates = incident.updates.filter((update) => update.audience === "client").map((u) => u.at);
  const first = earliest(clientUpdates);
  return first === null ? null : new Date(first).toISOString();
}

function firstUpdateEvidence(incident: MajorIncident): string | null {
  const first = earliest(incident.updates.map((update) => update.at));
  return first === null ? null : new Date(first).toISOString();
}

/**
 * SLA clocks run from the declaration time. A target with no evidence is
 * missed once its window closes (and always missed once the incident is closed).
 */
export function slaResults(incident: MajorIncident, now: number = Date.now()): SlaResult[] {
  const declared = toMs(incident.declaredAt);
  const closed = Boolean(incident.closedAt) || incident.phase === "Closed";
  const definitions: { key: SlaKey; targetMinutes: number; evidence: string | null }[] = [
    { key: "acknowledge", targetMinutes: incident.sla.acknowledgeMinutes, evidence: acknowledgeEvidence(incident) },
    { key: "notify_client", targetMinutes: incident.sla.notifyClientMinutes, evidence: clientNotifiedEvidence(incident) },
    { key: "first_update", targetMinutes: incident.sla.firstUpdateMinutes, evidence: firstUpdateEvidence(incident) },
  ];

  return definitions.map(({ key, targetMinutes, evidence }) => {
    const dueMs = declared + targetMinutes * MINUTE_MS;
    let status: SlaStatus;
    if (evidence) {
      status = toMs(evidence) <= dueMs ? "met" : "missed";
    } else if (closed || now > dueMs) {
      status = "missed";
    } else {
      status = "pending";
    }
    return {
      key,
      label: LABELS[key],
      targetMinutes,
      dueAt: new Date(dueMs).toISOString(),
      status,
      evidenceAt: evidence,
      remainingMs: dueMs - now,
    };
  });
}

export function slaCounts(results: readonly SlaResult[]): Record<SlaStatus, number> {
  return results.reduce<Record<SlaStatus, number>>(
    (counts, result) => ({ ...counts, [result.status]: counts[result.status] + 1 }),
    { met: 0, missed: 0, pending: 0 },
  );
}
