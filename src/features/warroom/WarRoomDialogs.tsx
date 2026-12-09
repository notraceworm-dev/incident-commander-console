import { useState } from "react";
import type { MajorIncident, Phase, Priority } from "../../data/schema";
import { PHASE_ORDER } from "../../data/schema";
import Modal from "../../components/Modal";
import { fieldErrors, phaseChangeSchema, priorityChangeSchema } from "../../data/validation";
import { phaseIndex } from "../../lib/incidentOps";

export function PhaseDialog({
  incident,
  onClose,
  onSubmit,
}: {
  incident: MajorIncident;
  onClose: () => void;
  onSubmit: (phase: Phase, reason: string) => void;
}) {
  const options = PHASE_ORDER.filter((phase) => phase !== incident.phase);
  const suggested = PHASE_ORDER[Math.min(phaseIndex(incident.phase) + 1, PHASE_ORDER.length - 1)];
  const [phase, setPhase] = useState<Phase>(options.includes(suggested) ? suggested : options[0]);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = phaseChangeSchema.safeParse({ phase, reason });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    onSubmit(parsed.data.phase, parsed.data.reason);
  };

  return (
    <Modal title="Change phase" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <p className="text-sm text-muted">
          Current phase: <strong className="text-fg">{incident.phase}</strong>. The change and the reason are written
          to the event log.
        </p>
        <div>
          <label htmlFor="phase-select" className="label">
            New phase
          </label>
          <select
            id="phase-select"
            className="select"
            value={phase}
            onChange={(event) => setPhase(event.target.value as Phase)}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="phase-reason" className="label">
            Reason
          </label>
          <textarea
            id="phase-reason"
            className="textarea"
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="What changed to justify this phase?"
            maxLength={500}
            aria-invalid={Boolean(errors.reason)}
          />
          {errors.reason && (
            <p className="mt-1 text-xs text-bad" role="alert">
              {errors.reason}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Change phase
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function PriorityDialog({
  incident,
  onClose,
  onSubmit,
}: {
  incident: MajorIncident;
  onClose: () => void;
  onSubmit: (priority: Priority, reason: string) => void;
}) {
  const [priority, setPriority] = useState<Priority>(incident.priority === "P1" ? "P2" : "P1");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = priorityChangeSchema.safeParse({ priority, reason });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    onSubmit(parsed.data.priority, parsed.data.reason);
  };

  return (
    <Modal title="Change priority" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <p className="text-sm text-muted">
          Changing priority restarts the update cadence from now. The change and reason are logged.
        </p>
        <div>
          <label htmlFor="priority-select" className="label">
            New priority
          </label>
          <select
            id="priority-select"
            className="select"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
          >
            <option value="P1">P1 — major, 30 min default cadence</option>
            <option value="P2">P2 — significant, 60 min default cadence</option>
          </select>
        </div>
        <div>
          <label htmlFor="priority-reason" className="label">
            Reason
          </label>
          <textarea
            id="priority-reason"
            className="textarea"
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Why is the priority changing?"
            maxLength={500}
            aria-invalid={Boolean(errors.reason)}
          />
          {errors.reason && (
            <p className="mt-1 text-xs text-bad" role="alert">
              {errors.reason}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Change priority
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CloseDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("Resolved, monitored and handed back to operations.");
  return (
    <Modal title="Close incident" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(reason.trim() || "Incident closed from the war room.");
        }}
        className="space-y-3"
      >
        <p className="text-sm text-muted">
          Closing sets the final phase to <strong className="text-fg">Closed</strong>, stops the update cadence and
          unlocks the post-incident package. The event log stays intact.
        </p>
        <div>
          <label htmlFor="close-reason" className="label">
            Closure note
          </label>
          <textarea
            id="close-reason"
            className="textarea"
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
          />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-danger">
            Close incident
          </button>
        </div>
      </form>
    </Modal>
  );
}
