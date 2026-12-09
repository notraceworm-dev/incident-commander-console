import type {
  ActionPriority,
  ActionStatus,
  Phase,
  Priority,
  WorkstreamStatus,
} from "../data/schema";
import type { SlaStatus } from "../lib/sla";
import { ACTION_STATUS_LABELS, WORKSTREAM_LABELS } from "../data/schema";

const PHASE_CLASS: Record<Phase, string> = {
  Declared: "badge-bad",
  Investigating: "badge-warn",
  Contained: "badge-info",
  Eradicating: "badge-medium",
  Recovering: "badge-medium",
  Monitoring: "badge-ok",
  Closed: "badge-neutral",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={priority === "P1" ? "badge badge-critical" : "badge badge-high"} title={`Priority ${priority}`}>
      {priority}
    </span>
  );
}

export function PhaseBadge({ phase }: { phase: Phase }) {
  return (
    <span className={`badge ${PHASE_CLASS[phase]}`} title={`Phase ${phase}`}>
      {phase}
    </span>
  );
}

const WORKSTREAM_CLASS: Record<WorkstreamStatus, string> = {
  not_started: "badge-neutral",
  in_progress: "badge-info",
  blocked: "badge-bad",
  done: "badge-ok",
};

export function WorkstreamBadge({ status }: { status: WorkstreamStatus }) {
  return <span className={`badge ${WORKSTREAM_CLASS[status]}`}>{WORKSTREAM_LABELS[status]}</span>;
}

const ACTION_STATUS_CLASS: Record<ActionStatus, string> = {
  open: "badge-neutral",
  in_progress: "badge-info",
  done: "badge-ok",
};

export function ActionStatusBadge({ status }: { status: ActionStatus }) {
  return <span className={`badge ${ACTION_STATUS_CLASS[status]}`}>{ACTION_STATUS_LABELS[status]}</span>;
}

const PRIORITY_CLASS: Record<ActionPriority, string> = {
  high: "badge-critical",
  medium: "badge-medium",
  low: "badge-neutral",
};

export function ActionPriorityBadge({ priority }: { priority: ActionPriority }) {
  return <span className={`badge ${PRIORITY_CLASS[priority]}`}>{priority}</span>;
}

const SLA_CLASS: Record<SlaStatus, string> = {
  met: "badge-ok",
  missed: "badge-bad",
  pending: "badge-warn",
};

const SLA_LABEL: Record<SlaStatus, string> = {
  met: "Met",
  missed: "Missed",
  pending: "Pending",
};

export function SlaBadge({ status }: { status: SlaStatus }) {
  return <span className={`badge ${SLA_CLASS[status]}`}>{SLA_LABEL[status]}</span>;
}

export function OverdueBadge() {
  return <span className="badge badge-bad">Overdue</span>;
}
