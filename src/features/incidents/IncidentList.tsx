import { useState } from "react";
import { FlaskConical, Plus, Trash2 } from "lucide-react";
import type { MajorIncident } from "../../data/schema";
import { PhaseBadge, PriorityBadge } from "../../components/Badges";
import SafeText from "../../components/SafeText";
import Modal from "../../components/Modal";
import { useNow } from "../../hooks/useNow";
import { cadenceInfo, incidentDurationMs } from "../../lib/cadence";
import { formatCountdown, formatDateTime, formatDuration } from "../../lib/time";
import type { DeclareForm } from "../../data/validation";
import DeclareWizard from "./DeclareWizard";

interface Props {
  incidents: MajorIncident[];
  storageError: boolean;
  onOpen: (id: string) => void;
  onDeclare: (input: DeclareForm) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
}

export default function IncidentList({ incidents, storageError, onOpen, onDeclare, onLoadSample, onClearAll }: Props) {
  const now = useNow(30_000);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const active = incidents.filter((incident) => incident.phase !== "Closed");
  const closed = incidents.filter((incident) => incident.phase === "Closed");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Major incidents</h1>
          <p className="text-sm text-muted">
            One page for status, owners, actions and the next stakeholder update. Everything stays in this browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={onLoadSample}>
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Load sample incident
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setWizardOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Declare incident
          </button>
        </div>
      </div>

      {storageError && (
        <p className="mt-4 rounded-lg border border-bad px-3 py-2 text-sm text-bad" role="alert">
          Local storage is unavailable or full, so changes will not persist across reloads. Export the post-incident
          package before closing the tab.
        </p>
      )}

      {incidents.length === 0 ? (
        <div className="card mt-4">
          <h2 className="card-title">No incidents yet</h2>
          <p className="text-sm text-muted">
            Declare a P1 or P2 to open a war room, or load the fictional Contoso Health sample to see the console with
            a live countdown and a populated event log. Sample data is never loaded unless you ask for it.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => setWizardOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Declare incident
            </button>
            <button type="button" className="btn" onClick={onLoadSample}>
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Try with sample data
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="mt-5" aria-labelledby="active-heading">
            <h2 id="active-heading" className="mb-2 text-lg font-semibold">
              Active <span className="text-sm font-normal text-muted">({active.length})</span>
            </h2>
            <IncidentTable incidents={active} now={now} onOpen={onOpen} emptyText="No active incidents. Closed incidents are below." />
          </section>

          <section className="mt-6" aria-labelledby="closed-heading">
            <h2 id="closed-heading" className="mb-2 text-lg font-semibold">
              Closed <span className="text-sm font-normal text-muted">({closed.length})</span>
            </h2>
            <IncidentTable incidents={closed} now={now} onOpen={onOpen} emptyText="No closed incidents yet." />
          </section>
        </>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <p className="text-xs text-faint">
          Incident data, event logs and sent updates live under the localStorage key
          incident-commander-console.v1. Nothing leaves this browser.
        </p>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => setConfirmClear(true)}
          disabled={incidents.length === 0}
          title={incidents.length === 0 ? "Nothing stored yet" : "Delete every incident and log from this browser"}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Clear all data
        </button>
      </div>

      {wizardOpen && (
        <DeclareWizard
          onCancel={() => setWizardOpen(false)}
          onDeclare={(input) => {
            onDeclare(input);
            setWizardOpen(false);
          }}
        />
      )}
      {confirmClear && (
        <Modal title="Clear all data" onClose={() => setConfirmClear(false)}>
          <p className="text-sm text-muted">
            This deletes every incident in this browser, including event logs and sent updates. It cannot be undone.
            Download any post-incident packages you still need first.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
            >
              Delete everything
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function IncidentTable({
  incidents,
  now,
  onOpen,
  emptyText,
}: {
  incidents: MajorIncident[];
  now: number;
  onOpen: (id: string) => void;
  emptyText: string;
}) {
  const sorted = [...incidents].sort((a, b) => Date.parse(b.declaredAt) - Date.parse(a.declaredAt));
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <caption className="sr-only">{emptyText}</caption>
        <thead>
          <tr>
            <th scope="col">Incident</th>
            <th scope="col">Client</th>
            <th scope="col">Priority</th>
            <th scope="col">Phase</th>
            <th scope="col">Declared</th>
            <th scope="col">Duration</th>
            <th scope="col">Next update</th>
            <th scope="col">
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr>
              <td colSpan={8} className="text-muted">
                {emptyText}
              </td>
            </tr>
          )}
          {sorted.map((incident) => {
            const cadence = cadenceInfo(incident, now);
            const nextLabel =
              cadence.state === "closed"
                ? "Closed"
                : cadence.state === "overdue"
                  ? "Overdue"
                  : cadence.state === "warning"
                    ? "Due soon"
                    : formatCountdown(cadence.remainingMs);
            const nextClass =
              cadence.state === "overdue"
                ? "badge-bad"
                : cadence.state === "warning"
                  ? "badge-warn"
                  : cadence.state === "closed"
                    ? "badge-neutral"
                    : "badge-info";
            return (
              <tr key={incident.id}>
                <td>
                  <div className="font-mono text-xs text-muted">{incident.caseNumber}</div>
                  <div className="font-medium">
                    <SafeText text={incident.title} iocs={incident.iocs} />
                  </div>
                </td>
                <td className="text-sm">
                  <SafeText text={incident.client} iocs={incident.iocs} />
                </td>
                <td>
                  <PriorityBadge priority={incident.priority} />
                </td>
                <td>
                  <PhaseBadge phase={incident.phase} />
                </td>
                <td className="whitespace-nowrap text-xs">{formatDateTime(incident.declaredAt)}</td>
                <td className="whitespace-nowrap text-sm">{formatDuration(incidentDurationMs(incident, now))}</td>
                <td>
                  <span className={`badge ${nextClass}`}>{nextLabel}</span>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-ghost whitespace-nowrap"
                    onClick={() => onOpen(incident.id)}
                    aria-label={`Open war room for ${incident.caseNumber}`}
                  >
                    Open
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
