import { useState } from "react";
import { Plus } from "lucide-react";
import type { MajorIncident, Workstream, WorkstreamStatus } from "../../data/schema";
import { WORKSTREAM_LABELS } from "../../data/schema";
import { WorkstreamBadge } from "../../components/Badges";
import Modal from "../../components/Modal";
import SafeText from "../../components/SafeText";
import { formatDateTime } from "../../lib/time";
import { firstError, workstreamFormSchema } from "../../data/validation";
import type { WorkstreamPatch } from "../../lib/incidentOps";

const COLUMNS: WorkstreamStatus[] = ["not_started", "in_progress", "blocked", "done"];

interface Props {
  incident: MajorIncident;
  onUpdate: (workstreamId: string, patch: WorkstreamPatch) => void;
  onAdd: (input: { name: string; owner: string }) => void;
}

export default function WorkstreamsPanel({ incident, onUpdate, onAdd }: Props) {
  const [editing, setEditing] = useState<Workstream | null>(null);
  const [adding, setAdding] = useState(false);

  return (
    <section className="card" aria-labelledby="workstreams-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="workstreams-heading" className="card-title mb-0">
          Workstreams
        </h2>
        <button type="button" className="btn btn-ghost" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add workstream
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((status) => {
          const items = incident.workstreams.filter((workstream) => workstream.status === status);
          return (
            <div key={status} className="workstream-column">
              <div className="mb-2 flex items-center justify-between gap-2">
                <WorkstreamBadge status={status} />
                <span className="text-xs text-muted">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.length === 0 && <p className="text-xs text-faint">None</p>}
                {items.map((workstream) => (
                  <article key={workstream.id} className="rounded-lg border border-line bg-bg/40 p-3">
                    <h3 className="text-sm font-semibold">
                      <SafeText text={workstream.name} iocs={incident.iocs} />
                    </h3>
                    <p className="text-xs text-muted">
                      {workstream.owner ? <SafeText text={workstream.owner} /> : "Unassigned"}
                    </p>
                    {workstream.note && (
                      <p className="mt-1 text-xs text-fg">
                        <SafeText text={workstream.note} iocs={incident.iocs} multiline />
                      </p>
                    )}
                    <p className="mt-1 text-[0.68rem] text-faint">updated {formatDateTime(workstream.updatedAt)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <label htmlFor={`ws-status-${workstream.id}`} className="text-xs text-muted">
                        Status
                      </label>
                      <select
                        id={`ws-status-${workstream.id}`}
                        className="select w-auto py-1 text-xs"
                        value={workstream.status}
                        onChange={(event) => onUpdate(workstream.id, { status: event.target.value as WorkstreamStatus })}
                      >
                        {COLUMNS.map((option) => (
                          <option key={option} value={option}>
                            {WORKSTREAM_LABELS[option]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-ghost px-2 py-1 text-xs"
                        onClick={() => setEditing(workstream)}
                        aria-label={`Edit workstream ${workstream.name}`}
                      >
                        Edit
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <WorkstreamDialog
          title={`Edit ${editing.name}`}
          initial={{ name: editing.name, owner: editing.owner, status: editing.status, note: editing.note }}
          onClose={() => setEditing(null)}
          onSubmit={(values) => {
            onUpdate(editing.id, values);
            setEditing(null);
          }}
        />
      )}
      {adding && (
        <WorkstreamDialog
          title="Add workstream"
          initial={{ name: "", owner: "", status: "not_started", note: "" }}
          onClose={() => setAdding(false)}
          onSubmit={(values) => {
            onAdd({ name: values.name, owner: values.owner });
            setAdding(false);
          }}
        />
      )}
    </section>
  );
}

function WorkstreamDialog({
  title,
  initial,
  onClose,
  onSubmit,
}: {
  title: string;
  initial: { name: string; owner: string; status: WorkstreamStatus; note: string };
  onClose: () => void;
  onSubmit: (values: { name: string; owner: string; status: WorkstreamStatus; note: string }) => void;
}) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = workstreamFormSchema.safeParse(values);
    if (!parsed.success) {
      setError(firstError(parsed.error));
      return;
    }
    onSubmit(parsed.data);
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="ws-name" className="label">
            Name
          </label>
          <input
            id="ws-name"
            className="input"
            value={values.name}
            onChange={(event) => setValues({ ...values, name: event.target.value })}
            maxLength={120}
          />
        </div>
        <div>
          <label htmlFor="ws-owner" className="label">
            Owner
          </label>
          <input
            id="ws-owner"
            className="input"
            value={values.owner}
            onChange={(event) => setValues({ ...values, owner: event.target.value })}
            maxLength={120}
          />
        </div>
        <div>
          <label htmlFor="ws-status" className="label">
            Status
          </label>
          <select
            id="ws-status"
            className="select"
            value={values.status}
            onChange={(event) => setValues({ ...values, status: event.target.value as WorkstreamStatus })}
          >
            {COLUMNS.map((status) => (
              <option key={status} value={status}>
                {WORKSTREAM_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ws-note" className="label">
            Latest note
          </label>
          <textarea
            id="ws-note"
            className="textarea"
            rows={3}
            value={values.note}
            onChange={(event) => setValues({ ...values, note: event.target.value })}
            maxLength={4000}
          />
        </div>
        {error && (
          <p className="text-sm text-bad" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
