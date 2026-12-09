import { useState } from "react";
import { ArrowLeft, Download, RotateCcw } from "lucide-react";
import type { MajorIncident } from "../../data/schema";
import { ROLE_LABELS } from "../../data/schema";
import CopyButton from "../../components/CopyButton";
import IncidentTabs, { type IncidentSection } from "../IncidentTabs";
import { postIncidentJson, postIncidentMarkdown } from "../../lib/exporters";
import { reopenIncident } from "../../lib/incidentOps";
import { actionCounts } from "../../lib/actions";
import { incidentDurationMs } from "../../lib/cadence";
import { slaResults } from "../../lib/sla";
import { formatDateTime, formatDuration } from "../../lib/time";
import { downloadText, exportFilename } from "../../utils/browser";
import { useNow } from "../../hooks/useNow";

interface Props {
  incident: MajorIncident;
  onUpdate: (updater: (incident: MajorIncident) => MajorIncident) => void;
  onNavigate: (section: IncidentSection) => void;
  onBack: () => void;
}

export default function PostIncidentView({ incident, onUpdate, onNavigate, onBack }: Props) {
  const now = useNow(30_000);
  const [format, setFormat] = useState<"markdown" | "json">("markdown");
  const [copiedNotice, setCopiedNotice] = useState("");

  const markdown = postIncidentMarkdown(incident, now);
  const json = postIncidentJson(incident, now);
  const sla = slaResults(incident, now);
  const counts = actionCounts(incident.actions, now);
  const author = incident.roles.find((role) => role.kind === "incident_commander")?.person || "Incident commander";

  const download = (extension: "md" | "json") => {
    const filename = exportFilename("incident-commander-console-post-incident", extension);
    if (extension === "md") downloadText(filename, markdown, "text/markdown;charset=utf-8");
    else downloadText(filename, json, "application/json");
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Incidents
        </button>
        <IncidentTabs incident={incident} current="post" onNavigate={onNavigate} />
      </div>

      <div className="mt-4">
        <h1 className="text-2xl font-semibold">Post-incident package</h1>
        <p className="text-sm text-muted">
          {incident.caseNumber} · {incident.title}
        </p>
      </div>

      {incident.phase !== "Closed" ? (
        <section className="card mt-4" aria-labelledby="not-closed-heading">
          <h2 id="not-closed-heading" className="card-title">
            Available once the incident is closed
          </h2>
          <p className="text-sm text-muted">
            The package is generated from the final event log, decisions, actions, updates and SLA results. Close the
            incident from the war room to unlock it. Nothing is lost by waiting: the log is append-only.
          </p>
          <button type="button" className="btn btn-primary mt-3" onClick={() => onNavigate("warroom")}>
            Go to the war room
          </button>
        </section>
      ) : (
        <>
          <section className="card mt-4" aria-labelledby="summary-heading">
            <h2 id="summary-heading" className="card-title">
              Final summary
            </h2>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Duration</dt>
                <dd className="text-xl font-semibold">{formatDuration(incidentDurationMs(incident, now))}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Declared → closed</dt>
                <dd className="text-sm">{formatDateTime(incident.declaredAt)}</dd>
                <dd className="text-sm">{incident.closedAt ? formatDateTime(incident.closedAt) : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Actions</dt>
                <dd className="text-sm">
                  {counts.done}/{counts.total} done · {counts.overdue} overdue at close
                </dd>
                <dd className="text-sm">{incident.updates.length} updates sent</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">SLA results</dt>
                <dd className="text-sm">
                  {sla.filter((result) => result.status === "met").length} met ·{" "}
                  {sla.filter((result) => result.status === "missed").length} missed
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-muted">
              Incident commander: {author}. {incident.decisions.length} decisions logged across{" "}
              {incident.workstreams.length} workstreams.
            </p>
          </section>

          <section className="card mt-4" aria-labelledby="package-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="package-heading" className="card-title mb-0">
                Package preview
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div role="group" aria-label="Preview format" className="flex gap-1">
                  <button
                    type="button"
                    className={format === "markdown" ? "btn btn-primary" : "btn"}
                    aria-pressed={format === "markdown"}
                    onClick={() => setFormat("markdown")}
                  >
                    Markdown
                  </button>
                  <button
                    type="button"
                    className={format === "json" ? "btn btn-primary" : "btn"}
                    aria-pressed={format === "json"}
                    onClick={() => setFormat("json")}
                  >
                    JSON
                  </button>
                </div>
                <button type="button" className="btn" onClick={() => download("md")}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download .md
                </button>
                <button type="button" className="btn" onClick={() => download("json")}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download .json
                </button>
                <CopyButton
                  text={format === "markdown" ? markdown : json}
                  label={format === "markdown" ? "Copy Markdown" : "Copy JSON"}
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    const at = new Date().toISOString();
                    onUpdate((current) => reopenIncident(current, author, at));
                    setCopiedNotice("Incident reopened in Monitoring.");
                  }}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reopen
                </button>
              </div>
            </div>
            {copiedNotice && (
              <p className="mt-2 text-sm text-ok" role="status">
                {copiedNotice}
              </p>
            )}
            <pre className="codeblock mt-3 max-h-[38rem] overflow-auto">{format === "markdown" ? markdown : json}</pre>
            <p className="mt-2 text-xs text-faint">
              Files are named incident-commander-console-post-incident-YYYY-MM-DD. Times carry their zone; the JSON
              keeps the raw UTC timestamps for the RCA tooling. Key roles:{" "}
              {incident.roles
                .filter((role) => role.person)
                .slice(0, 3)
                .map((role) => `${ROLE_LABELS[role.kind]}: ${role.person}`)
                .join(" · ")}
              .
            </p>
          </section>
        </>
      )}
    </div>
  );
}
