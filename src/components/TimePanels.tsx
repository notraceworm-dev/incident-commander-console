import type { MajorIncident } from "../data/schema";
import { cadenceInfo, incidentDurationMs } from "../lib/cadence";
import { slaResults } from "../lib/sla";
import { formatCountdown, formatDateTime, formatDuration, formatTime } from "../lib/time";
import { SlaBadge } from "./Badges";

export function ElapsedTime({ incident, now }: { incident: MajorIncident; now: number }) {
  const closed = incident.phase === "Closed";
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted">{closed ? "Duration" : "Elapsed"}</div>
      <div className="elapsed-value" aria-label={closed ? "Incident duration" : "Time since declaration"}>
        {formatDuration(incidentDurationMs(incident, now))}
      </div>
      <div className="text-xs text-muted">since {formatDateTime(incident.declaredAt)}</div>
    </div>
  );
}

const STATE_TEXT: Record<string, string> = {
  ok: "Scheduled",
  warning: "Due soon",
  overdue: "Overdue",
  closed: "Closed",
};

export function NextUpdateCountdown({ incident, now }: { incident: MajorIncident; now: number }) {
  const cadence = cadenceInfo(incident, now);
  if (cadence.closed) {
    return (
      <div>
        <div className="text-xs uppercase tracking-wide text-muted">Next update</div>
        <div className="countdown-value text-muted">Closed</div>
        <div className="text-xs text-muted">
          {incident.closedAt ? `closed ${formatDateTime(incident.closedAt)}` : "no further updates scheduled"}
        </div>
      </div>
    );
  }
  const colour =
    cadence.state === "overdue" ? "text-bad" : cadence.state === "warning" ? "text-warn" : "text-fg";
  const badgeClass =
    cadence.state === "overdue" ? "badge-bad" : cadence.state === "warning" ? "badge-warn" : "badge-info";
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-xs uppercase tracking-wide text-muted">Next update in</span>
        <span className={`badge ${badgeClass}`}>{STATE_TEXT[cadence.state]}</span>
      </div>
      <div className={`countdown-value ${colour}`} aria-label={`Next update countdown: ${STATE_TEXT[cadence.state]}`}>
        {cadence.remainingMs < 0 ? "-" : ""}
        {formatCountdown(cadence.remainingMs)}
      </div>
      <div className="text-xs text-muted">
        due {formatDateTime(cadence.dueAt)} · cadence {cadence.intervalMinutes} min
      </div>
    </div>
  );
}

export function SlaStrip({ incident, now }: { incident: MajorIncident; now: number }) {
  const results = slaResults(incident, now);
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {results.map((result) => (
        <div key={result.key} className="rounded-lg border border-line bg-bg/40 px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">{result.label}</span>
            <SlaBadge status={result.status} />
          </div>
          <div className="mt-1 text-sm">
            {result.status === "met" && result.evidenceAt
              ? `at ${formatTime(result.evidenceAt)}`
              : result.status === "missed"
                ? `target was ${result.targetMinutes} min`
                : `in ${formatDuration(Math.max(0, result.remainingMs))}`}
          </div>
          <div className="text-xs text-muted">
            {result.targetMinutes} min target · due {formatTime(result.dueAt)}
          </div>
        </div>
      ))}
    </div>
  );
}
