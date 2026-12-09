import type { Audience, MajorIncident, UpdateType } from "../data/schema";
import {
  AUDIENCE_LABELS,
  ROLE_LABELS,
  UPDATE_TYPE_LABELS,
  WORKSTREAM_LABELS,
} from "../data/schema";
import { cadenceInfo, incidentDurationMs } from "./cadence";
import { slaResults } from "./sla";
import { defang } from "./text";
import { formatDateTime, formatDuration, formatTime, zoneName } from "./time";
import { sortActions } from "./actions";

export interface UpdateOptions {
  /** IANA zone used for every absolute time in the text. Defaults to the browser zone. */
  timeZone?: string;
}

const DEFAULT_SUMMARY = "No verified summary recorded yet. The team is still establishing the facts.";
const DEFAULT_IMPACT = "Impact is still being assessed.";
const DEFAULT_HYPOTHESIS = "No working hypothesis recorded yet.";

const OPENING: Record<UpdateType, (incident: MajorIncident) => string> = {
  initial: (incident) =>
    `We are declaring a ${incident.priority} major incident affecting ${incident.client}. ` +
    "The team is mobilised and this is the initial notification.",
  periodic: (incident) => `This is the scheduled ${incident.priority} incident update for ${incident.client}.`,
  major: (incident) =>
    `There has been a major development in the ${incident.priority} incident affecting ${incident.client}.`,
  containment: (incident) =>
    `Containment has been achieved for the ${incident.priority} incident affecting ${incident.client}. ` +
    "The team is now moving through eradication and recovery.",
  resolution: (incident) =>
    `The ${incident.priority} incident affecting ${incident.client} has been resolved and is being closed.`,
};

function bullet(lines: readonly string[]): string {
  return lines.length > 0 ? lines.join("\n") : "- None recorded.";
}

export function generateUpdate(
  incident: MajorIncident,
  type: UpdateType,
  audience: Audience,
  now: number = Date.now(),
  options: UpdateOptions = {},
): string {
  const tz = options.timeZone;
  const humanise = audience === "technical" ? (value: string) => value : defang;
  const cadence = cadenceInfo(incident, now);
  const closed = incident.phase === "Closed";
  const elapsed = formatDuration(incidentDurationMs(incident, now));
  const blocks: string[] = [];

  blocks.push(
    [
      `INCIDENT UPDATE — ${incident.priority} ${incident.caseNumber}`,
      `${humanise(incident.client)} — ${humanise(incident.title)}`,
      `${UPDATE_TYPE_LABELS[type]} · ${AUDIENCE_LABELS[audience]}`,
      `All times ${zoneName(now, tz)}.`,
    ].join("\n"),
  );

  blocks.push(OPENING[type](incident));

  const isClient = audience === "client";
  const isExecutive = audience === "executive";

  blocks.push(
    `${isClient ? "WHAT HAPPENED" : "WHAT WE KNOW"}\n${humanise(incident.summary) || DEFAULT_SUMMARY}`,
  );

  if (!isClient && !isExecutive) {
    blocks.push(`CURRENT HYPOTHESIS\n${humanise(incident.hypothesis) || DEFAULT_HYPOTHESIS}`);
  }

  blocks.push(`IMPACT\n${humanise(incident.impact) || DEFAULT_IMPACT}`);

  const statusLines = [
    `Phase: ${incident.phase}`,
    `Priority: ${incident.priority}`,
    `Declared: ${formatDateTime(incident.declaredAt, tz)}`,
    `Elapsed: ${elapsed}`,
  ];
  if (closed && incident.closedAt) statusLines.push(`Closed: ${formatDateTime(incident.closedAt, tz)}`);
  blocks.push(`CURRENT STATUS\n${statusLines.join("\n")}`);

  if (isExecutive) {
    const counts = incident.workstreams.reduce<Record<string, number>>((acc, workstream) => {
      acc[workstream.status] = (acc[workstream.status] ?? 0) + 1;
      return acc;
    }, {});
    const summary = (Object.keys(counts) as (keyof typeof WORKSTREAM_LABELS)[])
      .map((status) => `${counts[status]} ${WORKSTREAM_LABELS[status].toLowerCase()}`)
      .join(", ");
    blocks.push(
      `WORKSTREAM SUMMARY\n${summary || "No workstreams recorded."}\n` +
        `Open actions: ${incident.actions.filter((action) => action.status !== "done").length}`,
    );
  } else if (!isClient) {
    const workstreams = incident.workstreams.map(
      (workstream) =>
        `- ${humanise(workstream.name)} — ${WORKSTREAM_LABELS[workstream.status]}` +
        `${workstream.owner ? ` — owner ${humanise(workstream.owner)}` : ""}` +
        `${workstream.note ? ` — ${humanise(workstream.note)}` : ""}`,
    );
    blocks.push(`WORKSTREAMS\n${bullet(workstreams)}`);
  } else {
    const workstreams = incident.workstreams.map(
      (workstream) => `- ${humanise(workstream.name)}: ${WORKSTREAM_LABELS[workstream.status]}`,
    );
    blocks.push(`WHAT WE ARE DOING\n${bullet(workstreams)}`);
  }

  const sorted = sortActions(incident.actions, now, "due").filter((action) => action.status !== "done");
  const actionLines = (isClient || isExecutive ? sorted.slice(0, 4) : sorted).map((action) => {
    const due = formatTime(action.dueAt, tz);
    if (isClient) return `- ${humanise(action.title)} (target ${due})`;
    if (isExecutive) return `- ${humanise(action.title)}`;
    return `- ${humanise(action.title)} — ${humanise(action.owner) || "unassigned"} — due ${due}`;
  });
  blocks.push(
    `${isClient ? "WHAT HAPPENS NEXT" : "ACTIONS IN PROGRESS"}\n${actionLines.length > 0 ? actionLines.join("\n") : "- No open actions."}`,
  );

  const recentDecisions = [...incident.decisions].slice(-3);
  if (!isClient && recentDecisions.length > 0) {
    const decisionLines = recentDecisions.map(
      (decision) =>
        `- ${formatTime(decision.at, tz)} — ${humanise(decision.decision)} (${humanise(decision.madeBy)})` +
        `${decision.rationale ? ` — ${humanise(decision.rationale)}` : ""}`,
    );
    blocks.push(`DECISIONS\n${decisionLines.join("\n")}`);
  }

  if (type === "containment" || type === "resolution") {
    const done = incident.workstreams.filter((workstream) => workstream.status === "done");
    blocks.push(
      `CONTAINMENT EVIDENCE\n${
        done.length > 0
          ? done.map((workstream) => `- ${humanise(workstream.name)}: done`).join("\n")
          : "- Containment workstreams are being confirmed; details follow in the next update."
      }`,
    );
  }

  if (type === "resolution") {
    const sla = slaResults(incident, now);
    blocks.push(
      `SLA RESULTS\n${sla
        .map((result) => `- ${result.label}: ${result.status} (target ${result.targetMinutes} min)`)
        .join("\n")}`,
    );
  }

  const nextSteps = sorted.slice(0, 5);
  if (nextSteps.length > 0 && !isExecutive) {
    blocks.push(
      `NEXT STEPS\n${nextSteps
        .map((action) => `- ${humanise(action.title)}${isClient ? "" : ` — ${humanise(action.owner) || "unassigned"}`}`)
        .join("\n")}`,
    );
  }

  if (closed) {
    blocks.push("NEXT UPDATE\nNo further updates are scheduled — the incident is closed.");
  } else {
    const remaining = formatDuration(Math.abs(cadence.remainingMs));
    const prefix = cadence.remainingMs < 0 ? "overdue by" : "in";
    blocks.push(
      `NEXT UPDATE\nNext update due ${formatDateTime(cadence.dueAt, tz)} (${prefix} ${remaining}).`,
    );
  }

  if (type !== "initial" && (audience === "technical" || audience === "management")) {
    const { callLink, dialIn, chatChannel } = incident.bridge;
    if (callLink || dialIn || chatChannel) {
      blocks.push(
        `BRIDGE\n${[
          callLink ? `Call: ${callLink}` : "",
          dialIn ? `Dial-in: ${dialIn}` : "",
          chatChannel ? `Chat: ${chatChannel}` : "",
        ]
          .filter(Boolean)
          .join("\n")}`,
      );
    }
  }

  const contactKind = isClient ? "client_contact" : "incident_commander";
  const contact = incident.roles.find((role) => role.kind === contactKind);
  blocks.push(
    `CONTACT\n${contact?.person || "Unassigned"} — ${ROLE_LABELS[contactKind]}` +
      `${contact?.contact ? ` (${humanise(contact.contact)})` : ""}`,
  );

  return `${blocks.join("\n\n")}\n`;
}
