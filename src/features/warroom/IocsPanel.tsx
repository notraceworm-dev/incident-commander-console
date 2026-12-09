import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Ioc, IocType, MajorIncident } from "../../data/schema";
import { IOC_TYPE_LABELS } from "../../data/schema";
import Modal from "../../components/Modal";
import CopyButton from "../../components/CopyButton";
import { defangIoc } from "../../lib/text";
import { iocFormSchema, firstError } from "../../data/validation";

interface Props {
  incident: MajorIncident;
  onAdd: (input: { type: IocType; value: string; note: string }) => void;
  onRemove: (iocId: string) => void;
}

export default function IocsPanel({ incident, onAdd, onRemove }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <section className="card" aria-labelledby="iocs-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="iocs-heading" className="card-title mb-0">
          Known IOCs
        </h2>
        <button type="button" className="btn btn-ghost px-2 py-1" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </button>
      </div>
      {incident.iocs.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          No indicators marked. Only indicators on this list are defanged in updates; contacts and internal addresses
          stay usable.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {incident.iocs.map((ioc) => (
            <IocRow key={ioc.id} ioc={ioc} onRemove={onRemove} />
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-faint">
        Displayed defanged for sharing. “Copy value” copies the real indicator for a tool or blocklist.
      </p>
      {open && (
        <IocDialog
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

function IocRow({ ioc, onRemove }: { ioc: Ioc; onRemove: (iocId: string) => void }) {
  return (
    <li className="py-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs uppercase tracking-wide text-muted">{IOC_TYPE_LABELS[ioc.type]}</span>
        <div className="flex items-center gap-1">
          <CopyButton className="btn btn-ghost px-2 py-1 text-xs" text={ioc.value} label="Copy value" />
          <button
            type="button"
            className="btn btn-ghost px-2 py-1"
            onClick={() => onRemove(ioc.id)}
            aria-label={`Remove IOC ${ioc.value}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="break-all font-mono text-xs text-fg">{defangIoc(ioc)}</div>
      {ioc.note && <div className="text-xs text-muted">{ioc.note}</div>}
    </li>
  );
}

function IocDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (input: { type: IocType; value: string; note: string }) => void;
}) {
  const [type, setType] = useState<IocType>("ip");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = iocFormSchema.safeParse({ type, value, note });
    if (!parsed.success) {
      setError(firstError(parsed.error));
      return;
    }
    onSave(parsed.data);
  };

  return (
    <Modal title="Add a known IOC" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="ioc-type" className="label">
            Type
          </label>
          <select
            id="ioc-type"
            className="select"
            value={type}
            onChange={(event) => setType(event.target.value as IocType)}
          >
            {(Object.keys(IOC_TYPE_LABELS) as IocType[]).map((option) => (
              <option key={option} value={option}>
                {IOC_TYPE_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ioc-value" className="label">
            Real value
          </label>
          <input
            id="ioc-value"
            className="input font-mono"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="203.0.113.45"
            maxLength={500}
            aria-invalid={Boolean(error)}
          />
        </div>
        <div>
          <label htmlFor="ioc-note" className="label">
            Note (optional)
          </label>
          <input
            id="ioc-note"
            className="input"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Where it was observed"
            maxLength={500}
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
            Add IOC
          </button>
        </div>
      </form>
    </Modal>
  );
}
