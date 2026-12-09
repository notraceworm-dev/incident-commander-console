import type { Audience, MajorIncident, UpdateType } from "../data/schema";
import { AUDIENCE_LABELS, ROLE_LABELS, UPDATE_TYPE_LABELS, WORKSTREAM_LABELS } from "../data/schema";
import { cadenceInfo } from "./cadence";
import { slaResults } from "./sla";
import { defangKnownIocs } from "./text";
import { formatDateTime, zoneName } from "./time";
import { isActionOverdue, sortActions } from "./actions";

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

/** First `count` sentences, used to keep the executive situation to 2–3 sentences. */
function firstSentences(text: string, count: number): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => sentence.trim().length > 0)
    .slice(0, count)
    .join(" ")
    .trim();
}

const CONTAINED_PHASES = new Set(["Contained", "Eradicating", "Recovering", "Monitoring", "Closed"]);

export function generateUpdate(
  incident: MajorIncident,
  type: UpdateType,
  audience: Audience,
  now: number = Date.now(),
  options: UpdateOptions = {},
): string {
  const tz = options.timeZone;
  const humanise = (value: string): string => defangKnownIocs(value, incident.iocs);
  const cadence = cadenceInfo(incident, now);
  const closed = incident.phase === "Closed";
  const isClient = audience === "client";
  const isExecutive = audience === "executive";
  const isInternal = audience === "technical" || audience === "management";
  const blocks: string[] = [];

  const statusLines = [
    `Phase: ${incident.phase}`,
    `Priority: ${incident.priority}`,
    `Declared: ${formatDateTime(incident.declaredAt, tz)}`,
  ];
  if (closed && incident.closedAt) statusLines.push(`Closed: ${formatDateTime(incident.closedAt, tz)}`);

  const sorted = sortActions(incident.actions, now, "due").filter((action) => action.status !== "done");
  const tasks = sorted.filter((action) => action.kind !== "decision");
  const overdueTasks = tasks.filter((action) => isActionOverdue(action, now));
  const upcomingTasks = tasks.filter((action) => !isActionOverdue(action, now));
  const decisionActions = sorted.filter((action) => action.kind === "decision");

  const nextUpdateBlock = (): string => {
    if (closed) return "NEXT UPDATE\nNo further updates are scheduled — the incident is closed.";
    if (cadence.remainingMs >= 0) {
      return `NEXT UPDATE\nNext update due ${formatDateTime(cadence.dueAt, tz)}.`;
    }
    if (isClient || isExecutive) return "NEXT UPDATE\nThe next update is in preparation.";
    return `NEXT UPDATE\nNext update was due ${formatDateTime(cadence.dueAt, tz)} and has not been sent yet.`;
  };

  const contactBlock = (kind: "client_contact" | "incident_commander"): string => {
    const contact = incident.roles.find((role) => role.kind === kind);
    return (
      `CONTACT\n${contact?.person || "Unassigned"} — ${ROLE_LABELS[kind]}` +
      `${contact?.contact ? ` (${contact.contact})` : ""}`
    );
  };

  blocks.push(
    [
      `INCIDENT UPDATE — ${incident.priority} ${incident.caseNumber}`,
      `${humanise(incident.client)} — ${humanise(incident.title)}`,
      `${UPDATE_TYPE_LABELS[type]} · ${AUDIENCE_LABELS[audience]}`,
      `All times ${zoneName(now, tz)}.`,
    ].join("\n"),
  );

  blocks.push(OPENING[type](incident));

  if (isExecutive) {
    const facts = firstSentences(incident.summary, 2);
    blocks.push(
      `SITUATION\nWe are managing a ${incident.priority} incident for ${humanise(incident.client)}, currently in the ` +
        `${incident.phase} phase.${facts ? ` ${humanise(facts)}` : ""}`,
    );
    blocks.push(`BUSINESS IMPACT\n${humanise(incident.impact) || DEFAULT_IMPACT}`);

    const contained = incident.actions
      .filter(
        (action) =>
          action.status === "done" &&
          action.kind === "action" &&
          /isolat|contain|block|reset|revoke|disable|purge/i.test(action.title),
      )
      .slice(0, 4)
      .map((action) => `- ${humanise(action.title)} — completed ${formatDateTime(action.completedAt ?? action.dueAt, tz)}`);
    blocks.push(
      `WHAT HAS BEEN CONTAINED\n${contained.length > 0 ? contained.join("\n") : "- Containment is still in progress."}`,
    );

    const risks: string[] = [];
    const blocked = incident.workstreams.filter((workstream) => workstream.status === "blocked");
    if (blocked.length > 0) {
      const names = blocked.map((workstream) => workstream.name).join(", ");
      risks.push(
        `${names} ${blocked.length === 1 ? "is" : "are"} blocked` +
          `${blocked[0].note ? ` — ${blocked[0].note}` : "."}`,
      );
    }
    if (overdueTasks.length > 0) {
      risks.push(
        `${overdueTasks.length} open action${overdueTasks.length === 1 ? " is" : "s are"} overdue, including "${overdueTasks[0].title}"`,
      );
    }
    if (!CONTAINED_PHASES.has(incident.phase)) risks.push("Containment is not yet confirmed.");
    blocks.push(
      `TOP RISKS\n${(risks.length > 0 ? risks : ["No material residual risk recorded."])
        .slice(0, 3)
        .map((risk) => `- ${humanise(risk)}`)
        .join("\n")}`,
    );

    const decisionLines = decisionActions.map((action) => {
      const deadline = formatDateTime(action.dueAt, tz);
      const timing = isActionOverdue(action, now) ? `deadline ${deadline} has passed` : `needed by ${deadline}`;
      return `- ${humanise(action.title)} — owner ${humanise(action.owner) || "unassigned"} — ${timing}`;
    });
    blocks.push(
      `DECISIONS NEEDED FROM THE EXECUTIVE\n${
        decisionLines.length > 0 ? decisionLines.join("\n") : "- No executive decisions are pending."
      }`,
    );

    blocks.push(nextUpdateBlock());
    blocks.push(contactBlock("incident_commander"));
    return `${blocks.join("\n\n")}\n`;
  }

  blocks.push(
    `${isClient ? "WHAT HAPPENED" : "WHAT WE KNOW"}\n${humanise(incident.summary) || DEFAULT_SUMMARY}`,
  );

  if (!isClient) {
    blocks.push(`CURRENT HYPOTHESIS\n${humanise(incident.hypothesis) || DEFAULT_HYPOTHESIS}`);
  }

  blocks.push(`IMPACT\n${humanise(incident.impact) || DEFAULT_IMPACT}`);
  blocks.push(`CURRENT STATUS\n${statusLines.join("\n")}`);

  if (isClient) {
    const workstreams = incident.workstreams.map(
      (workstream) => `- ${humanise(workstream.name)}: ${WORKSTREAM_LABELS[workstream.status]}`,
    );
    blocks.push(`WHAT WE ARE DOING\n${bullet(workstreams)}`);

    const groups: string[] = [];
    if (overdueTasks.length > 0) {
      groups.push(
        `In progress (taking longer than planned):\n${overdueTasks
          .slice(0, 4)
          .map((action) => `- ${humanise(action.title)}`)
          .join("\n")}`,
      );
    }
    if (upcomingTasks.length > 0) {
      groups.push(`Planned:\n${upcomingTasks
        .slice(0, 4)
        .map((action) => `- ${humanise(action.title)}`)
        .join("\n")}`);
    }
    blocks.push(
      `WHAT HAPPENS NEXT\n${groups.length > 0 ? groups.join("\n") : "- No open actions; the team is monitoring."}`,
    );
    blocks.push(nextUpdateBlock());
    blocks.push(contactBlock("client_contact"));
    return `${blocks.join("\n\n")}\n`;
  }

  const workstreamLines = incident.workstreams.map(
    (workstream) =>
      `- ${humanise(workstream.name)} — ${WORKSTREAM_LABELS[workstream.status]}` +
      `${workstream.owner ? ` — owner ${humanise(workstream.owner)}` : ""}` +
      `${workstream.note ? ` — ${humanise(workstream.note)}` : ""}`,
  );
  blocks.push(`WORKSTREAMS\n${bullet(workstreamLines)}`);

  const actionLines = [
    ...overdueTasks.map(
      (action) =>
        `- OVERDUE since ${formatDateTime(action.dueAt, tz)} — ${humanise(action.title)} — ${
          humanise(action.owner) || "unassigned"
        }`,
    ),
    ...upcomingTasks.map(
      (action) =>
        `- ${humanise(action.title)} — ${humanise(action.owner) || "unassigned"} — due ${formatDateTime(action.dueAt, tz)}`,
    ),
  ];
  blocks.push(`ACTIONS IN PROGRESS\n${actionLines.length > 0 ? actionLines.join("\n") : "- No open actions."}`);

  if (incident.decisions.length > 0) {
    const decisionLines = incident.decisions.map(
      (decision) =>
        `- ${formatDateTime(decision.at, tz)} — ${humanise(decision.decision)} (${humanise(decision.madeBy)})` +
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

  if (type === "resolution" && isInternal) {
    const sla = slaResults(incident, now);
    blocks.push(
      `SLA RESULTS\n${sla
        .map((result) => `- ${result.label}: ${result.status} (target ${result.targetMinutes} min)`)
        .join("\n")}`,
    );
  }

  blocks.push(nextUpdateBlock());

  if (type !== "initial" && isInternal) {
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

  blocks.push(contactBlock("incident_commander"));
  return `${blocks.join("\n\n")}\n`;
}
