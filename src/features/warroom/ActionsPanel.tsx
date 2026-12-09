import { useState } from "react";
import { Plus } from "lucide-react";
import type { ActionKind, ActionPriority, ActionStatus, IncidentAction, MajorIncident } from "../../data/schema";
import { ACTION_KIND_LABELS } from "../../data/schema";
import { ActionPriorityBadge, ActionStatusBadge, OverdueBadge } from "../../components/Badges";
import SafeText from "../../components/SafeText";
import { actionCounts, isActionOverdue, sortActions, type ActionSort } from "../../lib/actions";
import { formatDateTime } from "../../lib/time";
import { defaultDueInput, localInputToIso } from "../../utils/datetime";

export interface NewActionInput {
  title: string;
  owner: string;
  workstreamId: string | null;
  priority: ActionPriority;
  kind: ActionKind;
  dueAt: string;
}

interface Props {
  incident: MajorIncident;
  now: number;
  onAdd: (input: NewActionInput) => void;
  onSetStatus: (actionId: string, status: ActionStatus) => void;
}

export default function ActionsPanel({ incident, now, onAdd, onSetStatus }: Props) {
  const [sortBy, setSortBy] = useState<ActionSort>("due");
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState("");
  const [workstreamId, setWorkstreamId] = useState("");
  const [priority, setPriority] = useState<ActionPriority>("medium");
  const [kind, setKind] = useState<ActionKind>("action");
  const [due, setDue] = useState(defaultDueInput(30));
  const [error, setError] = useState("");

  const counts = actionCounts(incident.actions, now);
  const sorted = sortActions(incident.actions, now, sortBy);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (title.trim().length < 3) {
      setError("Describe the action in at least three characters.");
      return;
    }
    const dueAt = localInputToIso(due);
    if (!dueAt) {
      setError("Pick a valid due date and time.");
      return;
    }
    setError("");
    onAdd({ title, owner, workstreamId: workstreamId || null, priority, kind, dueAt });
    setTitle("");
    setOwner("");
  };

  return (
    <section className="card" aria-labelledby="actions-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="actions-heading" className="card-title mb-0">
          Actions
        </h2>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>{counts.open + counts.inProgress} open</span>
          <span aria-hidden="true">·</span>
          <span className={counts.overdue > 0 ? "text-bad" : ""}>{counts.overdue} overdue</span>
          <span aria-hidden="true">·</span>
          <span>{counts.done} done</span>
          <label htmlFor="action-sort" className="ml-2 text-xs">
            Sort
          </label>
          <select
            id="action-sort"
            className="select w-auto"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as ActionSort)}
          >
            <option value="due">Due time</option>
            <option value="priority">Priority</option>
            <option value="owner">Owner</option>
            <option value="status">Status</option>
            <option value="created">Newest</option>
          </select>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="table">
          <caption className="sr-only">Incident actions, overdue first</caption>
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Owner</th>
              <th scope="col">Due</th>
              <th scope="col">Priority</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="sr-only">Update</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr>
                <td colSpan={6} className="text-muted">
                  No actions yet. Add the first one below.
                </td>
              </tr>
            )}
            {sorted.map((action) => (
              <ActionRow key={action.id} action={action} incident={incident} now={now} onSetStatus={onSetStatus} />
            ))}
          </tbody>
        </table>
      </div>

      <form className="mt-4 border-t border-line pt-4" onSubmit={submit} aria-label="Quick add action">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Quick add</h3>
          <span className="text-xs text-faint">
            Shortcut <kbd className="kbd">a</kbd> focuses this form
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2">
            <label htmlFor="action-title" className="label">
              {kind === "decision" ? "Decision needed" : "Action"}
            </label>
            <input
              id="action-title"
              className="input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Isolate FIN-SRV-02"
              maxLength={200}
            />
          </div>
          <div>
            <label htmlFor="action-owner" className="label">
              Owner
            </label>
            <input
              id="action-owner"
              className="input"
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
              placeholder="Name"
              maxLength={120}
            />
          </div>
          <div>
            <label htmlFor="action-workstream" className="label">
              Workstream
            </label>
            <select
              id="action-workstream"
              className="select"
              value={workstreamId}
              onChange={(event) => setWorkstreamId(event.target.value)}
            >
              <option value="">None</option>
              {incident.workstreams.map((workstream) => (
                <option key={workstream.id} value={workstream.id}>
                  {workstream.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="action-priority" className="label">
              Priority
            </label>
            <select
              id="action-priority"
              className="select"
              value={priority}
              onChange={(event) => setPriority(event.target.value as ActionPriority)}
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label htmlFor="action-kind" className="label">
              Type
            </label>
            <select
              id="action-kind"
              className="select"
              value={kind}
              onChange={(event) => setKind(event.target.value as ActionKind)}
            >
              <option value="action">Action</option>
              <option value="decision">Decision needed</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="action-due" className="label">
              Due
            </label>
            <input
              id="action-due"
              type="datetime-local"
              className="input"
              value={due}
              onChange={(event) => setDue(event.target.value)}
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add action
            </button>
          </div>
        </div>
        {error && (
          <p className="mt-2 text-sm text-bad" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

function ActionRow({
  action,
  incident,
  now,
  onSetStatus,
}: {
  action: IncidentAction;
  incident: MajorIncident;
  now: number;
  onSetStatus: (actionId: string, status: ActionStatus) => void;
}) {
  const overdue = isActionOverdue(action, now);
  const workstream = incident.workstreams.find((item) => item.id === action.workstreamId);
  return (
    <tr className={overdue ? "border-l-2 border-l-bad" : undefined}>
      <td>
        <div className="font-medium">
          <SafeText text={action.title} iocs={incident.iocs} />
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {action.kind === "decision" && <span className="badge badge-warn">{ACTION_KIND_LABELS.decision}</span>}
          {workstream && <span className="text-xs text-muted">{workstream.name}</span>}
        </div>
      </td>
      <td className="text-sm">{action.owner ? <SafeText text={action.owner} /> : <span className="text-faint">Unassigned</span>}</td>
      <td className={`whitespace-nowrap text-sm ${overdue ? "text-bad" : ""}`}>
        {formatDateTime(action.dueAt)}
        {overdue && (
          <div className="mt-1">
            <OverdueBadge />
          </div>
        )}
      </td>
      <td>
        <ActionPriorityBadge priority={action.priority} />
      </td>
      <td>
        <ActionStatusBadge status={action.status} />
      </td>
      <td>
        <button
          type="button"
          className="btn btn-ghost whitespace-nowrap"
          onClick={() => onSetStatus(action.id, action.status === "done" ? "open" : "done")}
          aria-label={`${action.status === "done" ? "Reopen" : "Mark done"}: ${action.title}`}
        >
          {action.status === "done" ? "Reopen" : "Mark done"}
        </button>
      </td>
    </tr>
  );
}
