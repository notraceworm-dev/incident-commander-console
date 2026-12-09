import { useState } from "react";
import { Plus } from "lucide-react";
import type { MajorIncident } from "../../data/schema";
import { EVENT_TYPE_LABELS } from "../../data/schema";
import Modal from "../../components/Modal";
import SafeText from "../../components/SafeText";
import { formatDateTime, formatTime } from "../../lib/time";
import { decisionFormSchema, firstError } from "../../data/validation";

export function DecisionsPanel({
  incident,
  onAdd,
}: {
  incident: MajorIncident;
  onAdd: (input: { decision: string; madeBy: string; rationale: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const newestFirst = [...incident.decisions].reverse();

  return (
    <section className="card" aria-labelledby="decisions-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="decisions-heading" className="card-title mb-0">
          Decisions
        </h2>
        <button type="button" className="btn btn-ghost px-2 py-1" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Log
        </button>
      </div>
      {newestFirst.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No decisions logged yet.</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {newestFirst.map((decision) => (
            <li key={decision.id} className="border-l-2 border-accent/40 pl-3">
              <div className="text-xs text-muted">
                {formatTime(decision.at)} · <SafeText text={decision.madeBy} />
              </div>
              <p className="text-sm font-medium">
                <SafeText text={decision.decision} iocs={incident.iocs} multiline />
              </p>
              {decision.rationale && (
                <p className="text-xs text-muted">
                  <SafeText text={decision.rationale} iocs={incident.iocs} multiline />
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      {open && (
        <DecisionDialog
          onClose={() => setOpen(false)}
          onSave={(input) => {
            onAdd(input);
            setOpen(false);
          }}
        />
      )}
    </section>
  );
}

function DecisionDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (input: { decision: string; madeBy: string; rationale: string }) => void;
}) {
  const [decision, setDecision] = useState("");
  const [madeBy, setMadeBy] = useState("");
  const [rationale, setRationale] = useState("");
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = decisionFormSchema.safeParse({ decision, madeBy, rationale });
    if (!parsed.success) {
      setError(firstError(parsed.error));
      return;
    }
    onSave(parsed.data);
  };

  return (
    <Modal title="Log a decision" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="decision-text" className="label">
            Decision
          </label>
          <textarea
            id="decision-text"
            className="textarea"
            rows={3}
            value={decision}
            onChange={(event) => setDecision(event.target.value)}
            placeholder="Approve isolation of FIN-SRV-02"
            maxLength={4000}
          />
        </div>
        <div>
          <label htmlFor="decision-by" className="label">
            Made by
          </label>
          <input
            id="decision-by"
            className="input"
            value={madeBy}
            onChange={(event) => setMadeBy(event.target.value)}
            placeholder="Defaults to the incident commander"
            maxLength={120}
          />
        </div>
        <div>
          <label htmlFor="decision-rationale" className="label">
            Rationale
          </label>
          <textarea
            id="decision-rationale"
            className="textarea"
            rows={2}
            value={rationale}
            onChange={(event) => setRationale(event.target.value)}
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
            Log decision
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function LatestLogPanel({
  incident,
  onOpenTimeline,
}: {
  incident: MajorIncident;
  onOpenTimeline: () => void;
}) {
  const latest = incident.events.slice(-8).reverse();
  return (
    <section className="card" aria-labelledby="log-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="log-heading" className="card-title mb-0">
          Latest log entries
        </h2>
        <button type="button" className="btn btn-ghost px-2 py-1 text-xs" onClick={onOpenTimeline}>
          Full timeline
        </button>
      </div>
      <ol className="mt-3 space-y-2">
        {latest.map((event) => (
          <li key={event.id} className="log-line">
            <span className="text-muted">{formatDateTime(event.at)}</span>{" "}
            <span className="text-accent">[{EVENT_TYPE_LABELS[event.type]}]</span>{" "}
            <SafeText text={event.message} iocs={incident.iocs} />
          </li>
        ))}
        {latest.length === 0 && <li className="text-sm text-muted">No events yet.</li>}
      </ol>
    </section>
  );
}
