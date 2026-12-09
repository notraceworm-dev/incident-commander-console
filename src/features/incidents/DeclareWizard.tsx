import { useState } from "react";
import type { DeclareForm } from "../../data/validation";
import { declareSchema, declareStepOneSchema, fieldErrors } from "../../data/validation";
import Modal from "../../components/Modal";
import type { Priority } from "../../data/schema";

interface Props {
  onCancel: () => void;
  onDeclare: (input: DeclareForm) => void;
}

const EMPTY: DeclareForm = {
  title: "",
  client: "",
  priority: "P1",
  commander: "",
  summary: "",
  impact: "",
  hypothesis: "",
};

export default function DeclareWizard({ onCancel, onDeclare }: Props) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<DeclareForm>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof DeclareForm, value: string) => setValues({ ...values, [key]: value });

  const next = () => {
    const parsed = declareStepOneSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setStep(1);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = declareSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    onDeclare(parsed.data);
  };

  const error = (key: string) =>
    errors[key] ? (
      <p className="mt-1 text-xs text-bad" role="alert">
        {errors[key]}
      </p>
    ) : null;

  return (
    <Modal title="Declare a major incident" onClose={onCancel} wide>
      <p className="mb-3 text-xs text-muted">
        Step {step + 1} of 2 · {step === 0 ? "Basics" : "Initial context"} · the declaration is written to the event log
        as soon as you finish.
      </p>
      <form onSubmit={submit} className="space-y-3">
        {step === 0 ? (
          <>
            <div>
              <label htmlFor="declare-title" className="label">
                Incident title
              </label>
              <input
                id="declare-title"
                className="input"
                value={values.title}
                onChange={(event) => set("title", event.target.value)}
                placeholder="Ransomware precursor activity on file servers"
                maxLength={200}
                aria-invalid={Boolean(errors.title)}
              />
              {error("title")}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="declare-client" className="label">
                  Client
                </label>
                <input
                  id="declare-client"
                  className="input"
                  value={values.client}
                  onChange={(event) => set("client", event.target.value)}
                  placeholder="Contoso Health"
                  maxLength={120}
                  aria-invalid={Boolean(errors.client)}
                />
                {error("client")}
              </div>
              <div>
                <label htmlFor="declare-priority" className="label">
                  Priority
                </label>
                <select
                  id="declare-priority"
                  className="select"
                  value={values.priority}
                  onChange={(event) => set("priority", event.target.value as Priority)}
                >
                  <option value="P1">P1 — major incident</option>
                  <option value="P2">P2 — significant incident</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="declare-commander" className="label">
                Incident commander
              </label>
              <input
                id="declare-commander"
                className="input"
                value={values.commander}
                onChange={(event) => set("commander", event.target.value)}
                placeholder="Name of the person running the incident"
                maxLength={120}
                aria-invalid={Boolean(errors.commander)}
              />
              {error("commander")}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={next}>
                Next
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              <label htmlFor="declare-summary" className="label">
                What we know so far
              </label>
              <textarea
                id="declare-summary"
                className="textarea"
                rows={4}
                value={values.summary}
                onChange={(event) => set("summary", event.target.value)}
                placeholder="Verified facts: what was detected, where and when."
                maxLength={4000}
                aria-invalid={Boolean(errors.summary)}
              />
              {error("summary")}
            </div>
            <div>
              <label htmlFor="declare-impact" className="label">
                Impact (optional)
              </label>
              <textarea
                id="declare-impact"
                className="textarea"
                rows={2}
                value={values.impact}
                onChange={(event) => set("impact", event.target.value)}
                placeholder="Who and what is affected right now."
                maxLength={4000}
              />
            </div>
            <div>
              <label htmlFor="declare-hypothesis" className="label">
                Working hypothesis (optional)
              </label>
              <textarea
                id="declare-hypothesis"
                className="textarea"
                rows={2}
                value={values.hypothesis}
                onChange={(event) => set("hypothesis", event.target.value)}
                placeholder="Clearly label it as unconfirmed."
                maxLength={4000}
              />
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={() => setStep(0)}>
                Back
              </button>
              <div className="flex gap-2">
                <button type="button" className="btn btn-ghost" onClick={onCancel}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Declare incident
                </button>
              </div>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
