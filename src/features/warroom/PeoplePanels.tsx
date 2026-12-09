import { useState } from "react";
import { Pencil } from "lucide-react";
import type { Bridge, MajorIncident, RoleKind } from "../../data/schema";
import { ROLE_LABELS } from "../../data/schema";
import Modal from "../../components/Modal";
import SafeText from "../../components/SafeText";
import { formatDateTime } from "../../lib/time";
import { isHttpUrl } from "../../lib/text";
import { bridgeFormSchema, fieldErrors } from "../../data/validation";

export function RolesPanel({
  incident,
  onSaveRoles,
}: {
  incident: MajorIncident;
  onSaveRoles: (changes: { kind: RoleKind; person: string; contact: string }[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const assigned = incident.roles.filter((role) => role.person).length;

  return (
    <section className="card" aria-labelledby="roles-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="roles-heading" className="card-title mb-0">
          Roles
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">
            {assigned}/{incident.roles.length} assigned
          </span>
          <button type="button" className="btn btn-ghost px-2 py-1" onClick={() => setOpen(true)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
        </div>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {incident.roles.map((role) => (
          <li key={role.kind} className="py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs uppercase tracking-wide text-muted">{ROLE_LABELS[role.kind]}</span>
              {role.assignedAt && <span className="text-[0.68rem] text-faint">since {formatDateTime(role.assignedAt)}</span>}
            </div>
            <div className="text-sm">
              {role.person ? <SafeText text={role.person} /> : <span className="text-faint">Unassigned</span>}
            </div>
            {role.contact && (
              <div className="font-mono text-xs text-muted">
                <SafeText text={role.contact} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {open && (
        <RolesDialog
          incident={incident}
          onClose={() => setOpen(false)}
          onSave={(changes) => {
            onSaveRoles(changes);
            setOpen(false);
          }}
        />
      )}
    </section>
  );
}

function RolesDialog({
  incident,
  onClose,
  onSave,
}: {
  incident: MajorIncident;
  onClose: () => void;
  onSave: (changes: { kind: RoleKind; person: string; contact: string }[]) => void;
}) {
  const [values, setValues] = useState<Record<string, { person: string; contact: string }>>(() =>
    Object.fromEntries(incident.roles.map((role) => [role.kind, { person: role.person, contact: role.contact }])),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const changes = incident.roles
      .filter((role) => {
        const draft = values[role.kind];
        return draft && (draft.person !== role.person || draft.contact !== role.contact);
      })
      .map((role) => ({ kind: role.kind, person: values[role.kind].person, contact: values[role.kind].contact }));
    onSave(changes);
  };

  return (
    <Modal title="Roles and contacts" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_1.2fr]">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Role</span>
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Person and contact</span>
        </div>
        {incident.roles.map((role) => (
          <div key={role.kind} className="grid gap-2 sm:grid-cols-[1fr_1.2fr] sm:items-center">
            <span className="text-sm">{ROLE_LABELS[role.kind]}</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor={`role-person-${role.kind}`} className="sr-only">
                  {ROLE_LABELS[role.kind]} person
                </label>
                <input
                  id={`role-person-${role.kind}`}
                  className="input"
                  value={values[role.kind]?.person ?? ""}
                  onChange={(event) =>
                    setValues({ ...values, [role.kind]: { ...values[role.kind], person: event.target.value } })
                  }
                  placeholder="Name"
                  maxLength={120}
                />
              </div>
              <div>
                <label htmlFor={`role-contact-${role.kind}`} className="sr-only">
                  {ROLE_LABELS[role.kind]} contact
                </label>
                <input
                  id={`role-contact-${role.kind}`}
                  className="input"
                  value={values[role.kind]?.contact ?? ""}
                  onChange={(event) =>
                    setValues({ ...values, [role.kind]: { ...values[role.kind], contact: event.target.value } })
                  }
                  placeholder="Email or phone"
                  maxLength={200}
                />
              </div>
            </div>
          </div>
        ))}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save roles
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function BridgePanel({ incident, onSave }: { incident: MajorIncident; onSave: (bridge: Bridge) => void }) {
  const [open, setOpen] = useState(false);
  const { callLink, dialIn, chatChannel } = incident.bridge;
  return (
    <section className="card" aria-labelledby="bridge-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="bridge-heading" className="card-title mb-0">
          Bridge
        </h2>
        <button type="button" className="btn btn-ghost px-2 py-1" onClick={() => setOpen(true)}>
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Edit
        </button>
      </div>
      <dl className="mt-3 space-y-2 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Call</dt>
          <dd className="break-all">
            {callLink ? (
              isHttpUrl(callLink) ? (
                <a href={callLink} target="_blank" rel="noopener noreferrer">
                  {callLink}
                </a>
              ) : (
                <SafeText text={callLink} />
              )
            ) : (
              <span className="text-faint">Not set</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Dial-in</dt>
          <dd className="font-mono text-xs">{dialIn ? <SafeText text={dialIn} /> : <span className="text-faint">Not set</span>}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Chat channel</dt>
          <dd className="font-mono text-xs">
            {chatChannel ? <SafeText text={chatChannel} /> : <span className="text-faint">Not set</span>}
          </dd>
        </div>
      </dl>
      {open && (
        <BridgeDialog
          initial={incident.bridge}
          onClose={() => setOpen(false)}
          onSave={(bridge) => {
            onSave(bridge);
            setOpen(false);
          }}
        />
      )}
    </section>
  );
}

function BridgeDialog({
  initial,
  onClose,
  onSave,
}: {
  initial: Bridge;
  onClose: () => void;
  onSave: (bridge: Bridge) => void;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = bridgeFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    onSave(parsed.data);
  };

  return (
    <Modal title="Bridge details" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="bridge-call" className="label">
            Call link (http or https)
          </label>
          <input
            id="bridge-call"
            className="input"
            value={values.callLink}
            onChange={(event) => setValues({ ...values, callLink: event.target.value })}
            placeholder="https://meet.example.com/bridge"
            maxLength={400}
            aria-invalid={Boolean(errors.callLink)}
          />
          {errors.callLink && (
            <p className="mt-1 text-xs text-bad" role="alert">
              {errors.callLink}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="bridge-dialin" className="label">
            Dial-in and PIN
          </label>
          <input
            id="bridge-dialin"
            className="input"
            value={values.dialIn}
            onChange={(event) => setValues({ ...values, dialIn: event.target.value })}
            placeholder="+1-555-0100 · PIN 1234"
            maxLength={200}
          />
        </div>
        <div>
          <label htmlFor="bridge-chat" className="label">
            Chat channel
          </label>
          <input
            id="bridge-chat"
            className="input"
            value={values.chatChannel}
            onChange={(event) => setValues({ ...values, chatChannel: event.target.value })}
            placeholder="#inc-contoso-p1"
            maxLength={200}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save bridge
          </button>
        </div>
      </form>
    </Modal>
  );
}
