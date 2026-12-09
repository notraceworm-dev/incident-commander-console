import { useState } from "react";
import { ArrowLeft, Download, Plus } from "lucide-react";
import type { EventType, MajorIncident } from "../../data/schema";
import { EVENT_TYPE_LABELS } from "../../data/schema";
import CopyButton from "../../components/CopyButton";
import IncidentTabs, { type IncidentSection } from "../IncidentTabs";
import SafeText from "../../components/SafeText";
import { eventLogCsv } from "../../lib/exporters";
import { addNote } from "../../lib/incidentOps";
import { noteFormSchema } from "../../data/validation";
import { formatDateTime, zoneName } from "../../lib/time";
import { downloadText, exportFilename } from "../../utils/browser";

const TYPES = Object.keys(EVENT_TYPE_LABELS) as EventType[];

interface Props {
  incident: MajorIncident;
  onUpdate: (updater: (incident: MajorIncident) => MajorIncident) => void;
  onNavigate: (section: IncidentSection) => void;
  onBack: () => void;
}

export default function TimelineView({ incident, onUpdate, onNavigate, onBack }: Props) {
  const [typeFilter, setTypeFilter] = useState<"all" | EventType>("all");
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [author, setAuthor] = useState(
    incident.roles.find((role) => role.kind === "incident_commander")?.person || "Incident commander",
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const needle = query.trim().toLowerCase();
  const filtered = incident.events
    .filter((event) => (typeFilter === "all" ? true : event.type === typeFilter))
    .filter(
      (event) =>
        needle === "" ||
        event.message.toLowerCase().includes(needle) ||
        event.author.toLowerCase().includes(needle),
    )
    .slice()
    .reverse();

  const addEntry = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = noteFormSchema.safeParse({ text, author });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the entry");
      return;
    }
    const at = new Date().toISOString();
    onUpdate((current) => addNote(current, parsed.data.text, parsed.data.author, at));
    setText("");
    setError("");
    setNotice("Entry appended to the log.");
  };

  const downloadCsv = () => {
    downloadText(exportFilename("incident-commander-console-timeline", "csv"), eventLogCsv(incident), "text/csv;charset=utf-8");
  };

  const downloadJson = () => {
    const payload = {
      caseNumber: incident.caseNumber,
      exportedAt: new Date().toISOString(),
      timeZone: zoneName(),
      events: incident.events,
    };
    downloadText(
      exportFilename("incident-commander-console-timeline", "json"),
      JSON.stringify(payload, null, 2),
      "application/json",
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Incidents
        </button>
        <IncidentTabs incident={incident} current="timeline" onNavigate={onNavigate} />
      </div>

      <div className="mt-4">
        <h1 className="text-2xl font-semibold">Timeline and event log</h1>
        <p className="text-sm text-muted">
          {incident.caseNumber} · append-only record · {incident.events.length} entries · times shown with zone
        </p>
      </div>

      <section className="card mt-4" aria-labelledby="log-table-heading">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="log-filter-type" className="label">
              Filter by type
            </label>
            <select
              id="log-filter-type"
              className="select w-auto"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as "all" | EventType)}
            >
              <option value="all">All types</option>
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {EVENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[14rem] flex-1">
            <label htmlFor="log-search" className="label">
              Search entries
            </label>
            <input
              id="log-search"
              className="input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Hostname, decision, author…"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={downloadCsv}>
              <Download className="h-4 w-4" aria-hidden="true" />
              CSV
            </button>
            <button type="button" className="btn" onClick={downloadJson}>
              <Download className="h-4 w-4" aria-hidden="true" />
              JSON
            </button>
            <CopyButton text={eventLogCsv(incident)} label="Copy CSV" />
          </div>
        </div>
        <p className="mt-2 text-xs text-faint">
          Showing {filtered.length} of {incident.events.length}. Exports use real values and state the zone (UTC in the
          CSV header).
        </p>

        <div className="mt-3 max-h-[34rem] overflow-auto">
          <table className="table">
            <caption className="sr-only">Full event log, newest first</caption>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Type</th>
                <th scope="col">Author</th>
                <th scope="col">Entry</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-muted">
                    No entries match this filter.
                  </td>
                </tr>
              )}
              {filtered.map((event) => (
                <tr key={event.id}>
                  <td className="whitespace-nowrap font-mono text-xs">{formatDateTime(event.at)}</td>
                  <td className="whitespace-nowrap text-xs">{EVENT_TYPE_LABELS[event.type]}</td>
                  <td className="text-xs">
                    <SafeText text={event.author} />
                  </td>
                  <td className="log-line">
                    <SafeText text={event.message} iocs={incident.iocs} multiline />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card mt-4" aria-labelledby="manual-entry-heading">
        <h2 id="manual-entry-heading" className="card-title">
          Add a manual entry
        </h2>
        <form onSubmit={addEntry} className="grid gap-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
          <div>
            <label htmlFor="manual-text" className="label">
              Entry
            </label>
            <input
              id="manual-text"
              className="input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Bridge reissued after the first call dropped"
              maxLength={4000}
            />
          </div>
          <div>
            <label htmlFor="manual-author" className="label">
              Author
            </label>
            <input
              id="manual-author"
              className="input"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              maxLength={120}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Append entry
          </button>
        </form>
        {error && (
          <p className="mt-2 text-sm text-bad" role="alert">
            {error}
          </p>
        )}
        {notice && !error && (
          <p className="mt-2 text-sm text-ok" role="status">
            {notice}
          </p>
        )}
        <p className="mt-2 text-xs text-faint">
          Entries can only be appended. Nothing in this view edits or deletes an existing entry.
        </p>
      </section>
    </div>
  );
}
