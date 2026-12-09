import { useState } from "react";
import { Pencil } from "lucide-react";
import type { Ioc, MajorIncident } from "../../data/schema";
import type { EditableField } from "../../lib/incidentOps";
import SafeText from "../../components/SafeText";

const FIELDS: { field: EditableField; label: string; hint: string }[] = [
  { field: "summary", label: "What we know", hint: "Verified facts only; update it as the picture changes." },
  { field: "hypothesis", label: "Current hypothesis", hint: "Working theory, clearly labelled as unconfirmed." },
  { field: "impact", label: "Impact", hint: "Who and what is affected right now." },
];

interface Props {
  incident: MajorIncident;
  onSave: (field: EditableField, value: string) => void;
}

export default function SummaryPanel({ incident, onSave }: Props) {
  return (
    <section className="card" aria-labelledby="summary-heading">
      <h2 id="summary-heading" className="card-title">
        Incident picture
      </h2>
      <div className="space-y-4">
        {FIELDS.map(({ field, label, hint }) => (
          <EditableField
            key={field}
            id={`field-${field}`}
            label={label}
            hint={hint}
            value={incident[field]}
            iocs={incident.iocs}
            onSave={(value) => onSave(field, value)}
          />
        ))}
      </div>
    </section>
  );
}

function EditableField({
  id,
  label,
  hint,
  value,
  iocs,
  onSave,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  iocs: readonly Ioc[];
  onSave: (value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const start = () => {
    setDraft(value);
    setEditing(true);
  };

  const save = () => {
    onSave(draft);
    setEditing(false);
  };

  return (
    <div className="border-l-2 border-line pl-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        {editing ? (
          <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-muted">
            {label}
          </label>
        ) : (
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
        )}
        {!editing && (
          <button type="button" className="btn btn-ghost px-2 py-1" onClick={start} aria-label={`Edit ${label}`}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
        )}
      </div>
      {editing ? (
        <div className="space-y-2">
          <textarea
            id={id}
            className="textarea"
            rows={4}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-describedby={`${id}-hint`}
            maxLength={4000}
          />
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-primary" onClick={save}>
              Save
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <span id={`${id}-hint`} className="text-xs text-faint">
              Saving appends an event to the log.
            </span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-fg">
          <SafeText text={value || "Not recorded yet."} iocs={iocs} multiline className={value ? "" : "text-faint"} />
        </p>
      )}
      <p className="mt-1 text-xs text-faint">{hint}</p>
    </div>
  );
}
