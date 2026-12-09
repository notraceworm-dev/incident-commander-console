import type { MajorIncident } from "../data/schema";
import {
  ACTION_STATUS_LABELS,
  AUDIENCE_LABELS,
  EVENT_TYPE_LABELS,
  IOC_TYPE_LABELS,
  ROLE_LABELS,
  UPDATE_TYPE_LABELS,
  WORKSTREAM_LABELS,
} from "../data/schema";
import { actionCounts } from "./actions";
import { incidentDurationMs } from "./cadence";
import { toCsv } from "./csv";
import { slaResults } from "./sla";
import { formatDateTime, formatDuration, formatExportStamp, zoneName } from "./time";

const mdCell = (value: string): string => value.replaceAll("|", "\\|").replace(/\r?\n/g, " ").trim();

export function eventLogCsv(incident: MajorIncident): string {
  const rows: string[][] = [["Time (UTC)", "Type", "Author", "Entry"]];
  for (const event of incident.events) {
    rows.push([formatExportStamp(event.at), EVENT_TYPE_LABELS[event.type], event.author, event.message]);
  }
  return toCsv(rows);
}

export function actionsCsv(incident: MajorIncident): string {
  const rows: string[][] = [
    ["Action", "Type", "Owner", "Workstream", "Priority", "Due (UTC)", "Status", "Created (UTC)", "Completed (UTC)"],
  ];
  for (const action of incident.actions) {
    const workstream = incident.workstreams.find((item) => item.id === action.workstreamId);
    rows.push([
      action.title,
      action.kind === "decision" ? "Decision needed" : "Action",
      action.owner,
      workstream?.name ?? "",
      action.priority,
      formatExportStamp(action.dueAt),
      ACTION_STATUS_LABELS[action.status],
      formatExportStamp(action.createdAt),
      action.completedAt ? formatExportStamp(action.completedAt) : "",
    ]);
  }
  return toCsv(rows);
}

export interface PackageOptions {
  timeZone?: string;
}

export function postIncidentMarkdown(
  incident: MajorIncident,
  now: number = Date.now(),
  options: PackageOptions = {},
): string {
  const tz = options.timeZone;
  const zone = zoneName(now, tz);
  const sla = slaResults(incident, now);
  const counts = actionCounts(incident.actions, now);
  const lines: string[] = [];

  lines.push(`# Post-incident package — ${incident.caseNumber}`);
  lines.push("");
  lines.push(`**${incident.client} — ${incident.title}**`);
  lines.push("");
  lines.push(`- Priority: ${incident.priority}`);
  lines.push(`- Final phase: ${incident.phase}`);
  lines.push(`- Declared: ${formatDateTime(incident.declaredAt, tz)}`);
  lines.push(`- Closed: ${incident.closedAt ? formatDateTime(incident.closedAt, tz) : "not closed"}`);
  lines.push(`- Duration: ${formatDuration(incidentDurationMs(incident, now))}`);
  lines.push(`- Actions: ${counts.total} total, ${counts.done} done, ${counts.overdue} overdue at close`);
  lines.push(`- All times: ${zone}`);
  lines.push("");

  lines.push("## Key times");
  lines.push("");
  lines.push(`| Event | Time (${zone}) |`);
  lines.push("| --- | --- |");
  const keyTimes: [string, string][] = [["Incident declared", incident.declaredAt]];
  if (incident.closedAt) keyTimes.push(["Incident closed", incident.closedAt]);
  const firstUpdate = incident.updates[0];
  if (firstUpdate) keyTimes.push(["First update sent", firstUpdate.at]);
  const firstClientUpdate = incident.updates.find((update) => update.audience === "client");
  if (firstClientUpdate) keyTimes.push(["Client first notified", firstClientUpdate.at]);
  for (const [label, at] of keyTimes) lines.push(`| ${label} | ${formatDateTime(at, tz)} |`);
  lines.push("");

  lines.push("## Impact");
  lines.push("");
  lines.push(incident.impact || "No impact statement was recorded.");
  lines.push("");

  lines.push("## Summary (what we know)");
  lines.push("");
  lines.push(incident.summary || "No summary was recorded.");
  lines.push("");

  lines.push("## Hypothesis");
  lines.push("");
  lines.push(incident.hypothesis || "No hypothesis was recorded.");
  lines.push("");

  lines.push("## Known IOCs");
  lines.push("");
  if (incident.iocs.length === 0) lines.push("No IOCs were recorded.");
  else {
    lines.push("| Type | Value | Note |");
    lines.push("| --- | --- | --- |");
    for (const ioc of incident.iocs) {
      lines.push(`| ${IOC_TYPE_LABELS[ioc.type]} | \`${mdCell(ioc.value)}\` | ${mdCell(ioc.note) || "—"} |`);
    }
  }
  lines.push("");

  lines.push("## Roles");
  lines.push("");
  lines.push("| Role | Person | Contact | Assigned |");
  lines.push("| --- | --- | --- | --- |");
  for (const role of incident.roles) {
    lines.push(
      `| ${ROLE_LABELS[role.kind]} | ${mdCell(role.person) || "—"} | ${mdCell(role.contact) || "—"} | ${
        role.assignedAt ? formatDateTime(role.assignedAt, tz) : "—"
      } |`,
    );
  }
  lines.push("");

  lines.push("## Workstreams");
  lines.push("");
  if (incident.workstreams.length === 0) lines.push("No workstreams were recorded.");
  else {
    lines.push("| Workstream | Owner | Status | Latest note | Updated |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const workstream of incident.workstreams) {
      lines.push(
        `| ${mdCell(workstream.name)} | ${mdCell(workstream.owner) || "—"} | ${WORKSTREAM_LABELS[workstream.status]} | ${
          mdCell(workstream.note) || "—"
        } | ${formatDateTime(workstream.updatedAt, tz)} |`,
      );
    }
  }
  lines.push("");

  lines.push("## Decisions");
  lines.push("");
  if (incident.decisions.length === 0) lines.push("No decisions were logged.");
  for (const decision of incident.decisions) {
    lines.push(`- **${formatDateTime(decision.at, tz)}** — ${decision.decision} (${decision.madeBy})`);
    if (decision.rationale) lines.push(`  - Rationale: ${decision.rationale}`);
  }
  lines.push("");

  lines.push("## Actions");
  lines.push("");
  if (incident.actions.length === 0) lines.push("No actions were recorded.");
  else {
    lines.push("| Action | Type | Owner | Priority | Due | Status |");
    lines.push("| --- | --- | --- | --- | --- | --- |");
    for (const action of incident.actions) {
      lines.push(
        `| ${mdCell(action.title)} | ${action.kind === "decision" ? "Decision needed" : "Action"} | ${
          mdCell(action.owner) || "—"
        } | ${action.priority} | ${formatDateTime(
          action.dueAt,
          tz,
        )} | ${ACTION_STATUS_LABELS[action.status]}${action.completedAt ? ` (${formatDateTime(action.completedAt, tz)})` : ""} |`,
      );
    }
  }
  lines.push("");

  lines.push("## Updates sent");
  lines.push("");
  if (incident.updates.length === 0) lines.push("No updates were sent.");
  for (const update of incident.updates) {
    lines.push(`### ${UPDATE_TYPE_LABELS[update.type]} — ${AUDIENCE_LABELS[update.audience]} — ${formatDateTime(update.at, tz)}`);
    lines.push("");
    lines.push(update.text);
    lines.push("");
  }

  lines.push("## SLA results");
  lines.push("");
  lines.push("| Target | Result | Target window | Due | Evidence |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const result of sla) {
    lines.push(
      `| ${result.label} | ${result.status} | ${result.targetMinutes} min | ${formatDateTime(result.dueAt, tz)} | ${
        result.evidenceAt ? formatDateTime(result.evidenceAt, tz) : "—"
      } |`,
    );
  }
  lines.push("");

  lines.push("## Event log");
  lines.push("");
  lines.push(`| Time (${zone}) | Type | Author | Entry |`);
  lines.push("| --- | --- | --- | --- |");
  for (const event of incident.events) {
    lines.push(
      `| ${formatDateTime(event.at, tz)} | ${EVENT_TYPE_LABELS[event.type]} | ${mdCell(event.author)} | ${mdCell(event.message)} |`,
    );
  }
  lines.push("");
  lines.push("---");
  lines.push(`Generated by Incident Commander Console on ${formatDateTime(now, tz)}. Event log is append-only.`);
  lines.push("");

  return lines.join("\n");
}

export function postIncidentJson(
  incident: MajorIncident,
  now: number = Date.now(),
  options: PackageOptions = {},
): string {
  const payload = {
    generatedAt: new Date(now).toISOString(),
    generatedBy: "incident-commander-console",
    timeZone: zoneName(now, options.timeZone),
    schemaVersion: 1,
    incident,
    derived: {
      durationMs: incidentDurationMs(incident, now),
      sla: slaResults(incident, now),
      actionCounts: actionCounts(incident.actions, now),
      updatesSent: incident.updates.length,
      eventsLogged: incident.events.length,
    },
  };
  return JSON.stringify(payload, null, 2);
}
