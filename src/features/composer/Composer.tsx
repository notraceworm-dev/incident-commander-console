import { useState } from "react";
import { ArrowLeft, RefreshCw, Send } from "lucide-react";
import type { Audience, MajorIncident, UpdateType } from "../../data/schema";
import { AUDIENCE_LABELS, UPDATE_TYPE_LABELS } from "../../data/schema";
import CopyButton from "../../components/CopyButton";
import SafeText from "../../components/SafeText";
import IncidentTabs, { type IncidentSection } from "../IncidentTabs";
import { generateUpdate } from "../../lib/updateText";
import { textToMarkdown } from "../../lib/text";
import { formatDateTime, zoneName } from "../../lib/time";

const TYPES: UpdateType[] = ["initial", "periodic", "major", "containment", "resolution"];
const AUDIENCES: Audience[] = ["technical", "management", "executive", "client"];

interface Props {
  incident: MajorIncident;
  onMarkSent: (input: { type: UpdateType; audience: Audience; text: string }, at: string) => void;
  onNavigate: (section: IncidentSection) => void;
  onBack: () => void;
}

export default function Composer({ incident, onMarkSent, onNavigate, onBack }: Props) {
  const [type, setType] = useState<UpdateType>("periodic");
  const [audience, setAudience] = useState<Audience>("technical");
  const [text, setText] = useState(() => generateUpdate(incident, "periodic", "technical", Date.now()));
  const [error, setError] = useState("");
  const [sentNotice, setSentNotice] = useState("");

  const regenerate = (nextType: UpdateType, nextAudience: Audience) => {
    setText(generateUpdate(incident, nextType, nextAudience, Date.now()));
    setError("");
  };

  const chooseType = (next: UpdateType) => {
    setType(next);
    regenerate(next, audience);
  };

  const chooseAudience = (next: Audience) => {
    setAudience(next);
    regenerate(type, next);
  };

  const send = () => {
    if (text.trim().length < 10) {
      setError("Write the update before marking it sent.");
      return;
    }
    const at = new Date().toISOString();
    onMarkSent({ type, audience, text }, at);
    setSentNotice(`${UPDATE_TYPE_LABELS[type]} to ${AUDIENCE_LABELS[audience]} marked as sent. The countdown restarted.`);
    // Regenerate from the state the send produced so the next-update line is accurate.
    setText(generateUpdate({ ...incident, cadenceAnchorAt: at }, type, audience, Date.now()));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Incidents
        </button>
        <IncidentTabs incident={incident} current="composer" onNavigate={onNavigate} />
      </div>

      <div className="mt-4">
        <h1 className="text-2xl font-semibold">Update composer</h1>
        <p className="text-sm text-muted">
          {incident.caseNumber} · {incident.title}
        </p>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="card xl:col-span-2" aria-labelledby="composer-heading">
          <h2 id="composer-heading" className="card-title">
            Compose from live state
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="update-type" className="label">
                Update type
              </label>
              <select
                id="update-type"
                className="select"
                value={type}
                onChange={(event) => chooseType(event.target.value as UpdateType)}
              >
                {TYPES.map((option) => (
                  <option key={option} value={option}>
                    {UPDATE_TYPE_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="update-audience" className="label">
                Audience
              </label>
              <select
                id="update-audience"
                className="select"
                value={audience}
                onChange={(event) => chooseAudience(event.target.value as Audience)}
              >
                {AUDIENCES.map((option) => (
                  <option key={option} value={option}>
                    {AUDIENCE_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label htmlFor="update-text" className="label">
              Update text (editable)
            </label>
            <textarea
              id="update-text"
              className="textarea min-h-[22rem] text-sm"
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-describedby="update-hint"
              maxLength={20000}
            />
            <p id="update-hint" className="mt-1 text-xs text-faint">
              Times are generated in {zoneName()}. Technical audience keeps real hostnames and addresses; other
              audiences are defanged. Editing does not log anything until you mark it sent.
            </p>
          </div>

          {error && (
            <p className="mt-2 text-sm text-bad" role="alert">
              {error}
            </p>
          )}
          {sentNotice && (
            <p className="mt-2 text-sm text-ok" role="status">
              {sentNotice}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className="btn" onClick={() => regenerate(type, audience)}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Regenerate
            </button>
            <CopyButton text={text} label="Copy plain text" />
            <CopyButton text={textToMarkdown(text)} label="Copy Markdown" />
            <button type="button" className="btn btn-primary ml-auto" onClick={send}>
              <Send className="h-4 w-4" aria-hidden="true" />
              Mark as sent
            </button>
          </div>
        </section>

        <section className="card" aria-labelledby="history-heading">
          <h2 id="history-heading" className="card-title">
            Sent updates ({incident.updates.length})
          </h2>
          {incident.updates.length === 0 ? (
            <p className="text-sm text-muted">No updates sent yet.</p>
          ) : (
            <ol className="space-y-3">
              {[...incident.updates].reverse().map((update) => (
                <li key={update.id} className="rounded-lg border border-line bg-bg/40 p-3">
                  <div className="text-sm font-medium">{UPDATE_TYPE_LABELS[update.type]}</div>
                  <div className="text-xs text-muted">
                    {AUDIENCE_LABELS[update.audience]} · {formatDateTime(update.at)}
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-accent">Show text</summary>
                    <p className="mt-2 whitespace-pre-wrap text-xs text-fg">
                      <SafeText text={update.text} iocs={incident.iocs} multiline />
                    </p>
                    <div className="mt-2">
                      <CopyButton className="btn btn-ghost px-2 py-1 text-xs" text={update.text} label="Copy" />
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
