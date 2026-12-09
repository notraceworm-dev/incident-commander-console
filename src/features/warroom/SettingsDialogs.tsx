import { useState } from "react";
import type { MajorIncident } from "../../data/schema";
import Modal from "../../components/Modal";
import { fieldErrors, settingsFormSchema } from "../../data/validation";

export function SettingsDialog({
  incident,
  onClose,
  onSubmit,
}: {
  incident: MajorIncident;
  onClose: () => void;
  onSubmit: (values: {
    p1Minutes: number;
    p2Minutes: number;
    acknowledgeMinutes: number;
    notifyClientMinutes: number;
    firstUpdateMinutes: number;
  }) => void;
}) {
  const [values, setValues] = useState({
    p1Minutes: String(incident.cadence.p1Minutes),
    p2Minutes: String(incident.cadence.p2Minutes),
    acknowledgeMinutes: String(incident.sla.acknowledgeMinutes),
    notifyClientMinutes: String(incident.sla.notifyClientMinutes),
    firstUpdateMinutes: String(incident.sla.firstUpdateMinutes),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (key: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues({ ...values, [key]: event.target.value });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = settingsFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    onSubmit(parsed.data);
  };

  return (
    <Modal title="Cadence and SLA settings" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Update cadence (minutes)</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-p1" className="label">
                P1 interval
              </label>
              <input id="settings-p1" type="number" min={1} max={1440} className="input" value={values.p1Minutes} onChange={update("p1Minutes")} />
            </div>
            <div>
              <label htmlFor="settings-p2" className="label">
                P2 interval
              </label>
              <input id="settings-p2" type="number" min={1} max={1440} className="input" value={values.p2Minutes} onChange={update("p2Minutes")} />
            </div>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">SLA targets (minutes from declaration)</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label htmlFor="settings-ack" className="label">
                Acknowledge
              </label>
              <input id="settings-ack" type="number" min={1} max={1440} className="input" value={values.acknowledgeMinutes} onChange={update("acknowledgeMinutes")} />
            </div>
            <div>
              <label htmlFor="settings-client" className="label">
                Notify client
              </label>
              <input id="settings-client" type="number" min={1} max={1440} className="input" value={values.notifyClientMinutes} onChange={update("notifyClientMinutes")} />
            </div>
            <div>
              <label htmlFor="settings-first" className="label">
                First update
              </label>
              <input id="settings-first" type="number" min={1} max={1440} className="input" value={values.firstUpdateMinutes} onChange={update("firstUpdateMinutes")} />
            </div>
          </div>
        </fieldset>
        {Object.keys(errors).length > 0 && (
          <p className="text-sm text-bad" role="alert">
            {Object.values(errors)[0]}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save settings
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const shortcuts = [
    ["a", "Focus the quick-add action form"],
    ["u", "Open the update composer"],
    ["t", "Open the timeline"],
    ["p", "Toggle presentation mode"],
    ["Esc", "Close a dialog"],
    ["?", "Show this help"],
  ];
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose}>
      <dl className="space-y-2">
        {shortcuts.map(([key, description]) => (
          <div key={key} className="flex items-center justify-between gap-4">
            <dt>
              <kbd className="kbd">{key}</kbd>
            </dt>
            <dd className="text-sm text-muted">{description}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
