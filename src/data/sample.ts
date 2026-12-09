import type { ActionKind, MajorIncident } from "./schema";
import {
  addAction,
  addDecision,
  addIoc,
  addWorkstream,
  changePhase,
  createIncident,
  markUpdateSent,
  setActionStatus,
  updateBridge,
  updateRole,
  updateWorkstream,
} from "../lib/incidentOps";

const MINUTE = 60_000;

/**
 * Fictional P1 used only when the analyst clicks "Load sample incident".
 * Every time is relative to `nowMs` so the countdown and SLA clocks are live.
 * Operations are applied in chronological order so the event log reads correctly.
 */
export function createSampleIncident(nowMs: number = Date.now()): MajorIncident {
  const at = (minutesAgo: number): string => new Date(nowMs - minutesAgo * MINUTE).toISOString();
  const ic = "Priya Raman";
  let incident = createIncident(
    {
      title: "Ransomware precursor activity on Contoso Health file servers",
      client: "Contoso Health",
      priority: "P1",
      commander: ic,
      summary:
        "The EDR platform flagged Cobalt Strike beacon-like activity on FIN-SRV-02 and FIN-SRV-03, with callbacks " +
        "to 203.0.113.45 and cdn-sync.example.net. Privileged account logons came from an unmanaged workstation " +
        "(10.20.14.77), and three file servers show renamed files with a .locked extension. No data exfiltration " +
        "has been confirmed yet.",
      hypothesis:
        "A stolen privileged credential is being used to stage ransomware on the finance file servers. The actor " +
        "appears to be moving laterally from an unmanaged workstation before deploying the payload.",
      impact:
        "Finance file shares for 480 staff are unavailable. Payroll processing for the current cycle is at risk. " +
        "No patient-facing clinical systems are affected.",
      caseNumber: "INC-2026-0007",
      now: at(74),
    },
    7,
  );

  incident = updateRole(incident, "incident_commander", ic, "priya.raman@example.com · +1-555-0142", ic, at(73));
  incident = updateRole(incident, "technical_lead", "Marcus Webb", "marcus.webb@example.com · +1-555-0117", ic, at(72));
  incident = updateRole(incident, "comms_lead", "Ravi Menon", "ravi.menon@example.com · +1-555-0128", ic, at(72));
  incident = updateRole(incident, "scribe", "Nadia Haddad", "nadia.haddad@example.com · +1-555-0135", ic, at(71));
  incident = updateRole(incident, "client_contact", "Elena Petrova", "elena.petrova@example.com · +1-555-0164", ic, at(71));
  incident = updateRole(incident, "legal_privacy", "Tom Becker", "legal@example.com · +1-555-0171", ic, at(70));
  incident = updateRole(incident, "exec_sponsor", "Aisha Khan", "aisha.khan@example.com · +1-555-0189", ic, at(70));

  incident = markUpdateSent(
    incident,
    {
      type: "initial",
      audience: "client",
      text:
        "INCIDENT UPDATE — P1 INC-2026-0007\n" +
        "Contoso Health — Ransomware precursor activity on file servers\n" +
        "Initial notification · Client\n\n" +
        "We are declaring a P1 major incident affecting Contoso Health. Suspicious activity was detected on two " +
        "finance file servers and access to those servers has been blocked as a precaution.\n\n" +
        "IMPACT: Finance file shares are currently unavailable to approximately 480 staff. No clinical systems " +
        "are affected and no data exfiltration has been confirmed.\n\n" +
        "WHAT WE ARE DOING: We are containing the affected servers, resetting privileged credentials and " +
        "preserving forensic evidence. Your named contact is Elena Petrova.\n\n" +
        "We will provide a further update within 30 minutes, or sooner if the situation changes materially.",
    },
    "Ravi Menon",
    at(70),
  );

  incident = updateBridge(
    incident,
    {
      callLink: "https://meet.example.com/contoso-p1-bridge",
      dialIn: "+1-555-0199 · PIN 4412",
      chatChannel: "#inc-contoso-p1",
    },
    ic,
    at(69),
  );

  incident = addIoc(incident, { type: "ip", value: "203.0.113.45", note: "Beacon destination in proxy logs" }, ic, at(69));
  incident = addIoc(
    incident,
    { type: "domain", value: "cdn-sync.example.net", note: "Beacon host resolved from FIN-SRV-02" },
    ic,
    at(69),
  );
  incident = addIoc(
    incident,
    { type: "url", value: "https://cdn-sync.example.net/update.ps1", note: "Stager URL blocked at the proxy" },
    ic,
    at(68),
  );
  incident = addIoc(
    incident,
    {
      type: "hash",
      value: "6f1d2c9b7a4e8f305d6c1b9a2e7f4c8d3a6b1e9f2c5d8a7b4e1f6c3a9d2b5e8f",
      note: "SHA-256 of the stager seen on FIN-SRV-02",
    },
    ic,
    at(68),
  );

  const addWs = (name: string, owner: string): string => {
    incident = addWorkstream(incident, { name, owner }, ic, at(68));
    const created = incident.workstreams.find((workstream) => workstream.name === name);
    if (!created) throw new Error(`sample workstream missing: ${name}`);
    return created.id;
  };

  const endpoint = addWs("Endpoint containment", "Marcus Webb");
  const identity = addWs("Identity", "Dana Ilyas");
  const email = addWs("Email purge", "Sam Okafor");
  const forensics = addWs("Forensics", "Lena Fischer");
  const comms = addWs("Comms", "Ravi Menon");

  incident = addDecision(
    incident,
    {
      decision: "Declare a P1 major incident and open the war room",
      madeBy: ic,
      rationale: "Ransomware precursor activity on three file servers combined with privileged account misuse.",
    },
    ic,
    at(67),
  );
  incident = changePhase(incident, "Investigating", "Confirmed beacon-like traffic on two finance servers.", ic, at(66));

  const addSampleAction = (
    title: string,
    owner: string,
    workstreamId: string,
    priority: "high" | "medium" | "low",
    dueInMinutes: number,
    createdAt: number,
    kind: ActionKind = "action",
  ): string => {
    incident = addAction(
      incident,
      { title, owner, workstreamId, priority, dueAt: at(-dueInMinutes), kind },
      ic,
      at(createdAt),
    );
    const created = incident.actions.find((action) => action.title === title);
    if (!created) throw new Error(`sample action missing: ${title}`);
    return created.id;
  };

  const isolate = addSampleAction("Isolate FIN-SRV-02 and FIN-SRV-03", "Marcus Webb", endpoint, "high", -25, 66);
  const resetAccounts = addSampleAction("Reset 12 privileged accounts", "Dana Ilyas", identity, "high", -10, 65);
  const purgeMail = addSampleAction("Purge 214 malicious messages from mailboxes", "Sam Okafor", email, "medium", -15, 64);
  const memoryCapture = addSampleAction("Capture memory on FIN-SRV-02", "Lena Fischer", forensics, "high", -40, 63);
  const mailboxRule = addSampleAction("Review inbox rule scope across 12 accounts", "Sam Okafor", email, "high", -5, 61);
  const telemetry = addSampleAction("Collect EDR telemetry from 41 hosts", "Marcus Webb", endpoint, "medium", 30, 60);
  addSampleAction("Rotate service credentials", "Dana Ilyas", identity, "high", 60, 59);
  addSampleAction("Preserve firewall and proxy logs for 10.20.14.77", "Lena Fischer", forensics, "low", 120, 58);
  const draftClient = addSampleAction("Draft the initial client notification", "Ravi Menon", comms, "high", -15, 57);
  const backups = addSampleAction("Validate backups for the finance file share", "Marcus Webb", endpoint, "medium", 75, 56);
  addSampleAction("Approve notifying the cyber insurer", "Aisha Khan", comms, "high", 30, 55, "decision");
  addSampleAction("Approve weekend overtime for restoration", "Aisha Khan", comms, "medium", 45, 54, "decision");

  incident = setActionStatus(incident, draftClient, "done", "Ravi Menon", at(52));

  incident = addDecision(
    incident,
    {
      decision: "Isolate FIN-SRV-02 and FIN-SRV-03 from the network",
      madeBy: ic,
      rationale: "Lateral movement attempts observed; containment outweighs the availability impact.",
    },
    ic,
    at(44),
  );
  incident = changePhase(incident, "Contained", "Both affected servers isolated; no further beacon traffic observed.", ic, at(43));
  incident = setActionStatus(incident, isolate, "done", "Marcus Webb", at(42));
  incident = setActionStatus(incident, mailboxRule, "in_progress", "Sam Okafor", at(41));

  incident = markUpdateSent(
    incident,
    {
      type: "periodic",
      audience: "management",
      text:
        "INCIDENT UPDATE — P1 INC-2026-0007\n" +
        "Periodic update · Management\n\n" +
        "CURRENT STATUS: Contained. Two finance file servers remain isolated while we eradicate the payload " +
        "and confirm the initial access path.\n\n" +
        "IMPACT: Finance file shares are unavailable to 480 staff. Payroll processing for the current cycle is " +
        "at risk; a workaround through restored backups is being validated.\n\n" +
        "ACTIONS IN PROGRESS: EDR sweep across 41 hosts, privileged credential rotation, forensic imaging of " +
        "FIN-SRV-02, and an Exchange purge pending admin approval.\n\n" +
        "DECISION: External forensics engaged under the Litware retainer.\n\n" +
        "NEXT UPDATE: within 30 minutes.",
    },
    "Ravi Menon",
    at(40),
  );

  incident = setActionStatus(incident, telemetry, "in_progress", "Marcus Webb", at(39));
  incident = setActionStatus(incident, resetAccounts, "done", "Dana Ilyas", at(38));
  incident = setActionStatus(incident, purgeMail, "in_progress", "Sam Okafor", at(37));
  incident = setActionStatus(incident, memoryCapture, "done", "Lena Fischer", at(36));
  incident = setActionStatus(incident, backups, "in_progress", "Marcus Webb", at(35));

  incident = addDecision(
    incident,
    {
      decision: "Keep the client update cadence at 30 minutes until containment is confirmed",
      madeBy: "Ravi Menon",
      rationale: "The client asked for a predictable cadence; we have enough verified facts for each update.",
    },
    ic,
    at(33),
  );

  incident = addDecision(
    incident,
    {
      decision: "Engage Litware forensics under the retainer",
      madeBy: "Aisha Khan",
      rationale: "Internal capacity is insufficient for disk-level forensics within the SLA.",
    },
    ic,
    at(31),
  );

  incident = updateWorkstream(
    incident,
    endpoint,
    { status: "in_progress", note: "Both servers isolated; EDR sweep on 41 hosts at 62 percent." },
    "Marcus Webb",
    at(30),
  );
  incident = updateWorkstream(
    incident,
    identity,
    { status: "in_progress", note: "12 privileged accounts reset; token issuance under review." },
    "Dana Ilyas",
    at(28),
  );

  incident = markUpdateSent(
    incident,
    {
      type: "major",
      audience: "technical",
      text:
        "INCIDENT UPDATE — P1 INC-2026-0007\n" +
        "Major development · Technical team\n\n" +
        "Both affected servers (FIN-SRV-02, FIN-SRV-03) are isolated and no further beacon traffic has been " +
        "observed from 10.20.14.77. Memory capture on FIN-SRV-02 is complete; disk imaging is at 41 percent.\n\n" +
        "OPEN ITEMS: Exchange purge is blocked on admin approval. Inbox rule scope review is in progress across " +
        "12 accounts. Service account rotation is scheduled within the hour.\n\n" +
        "Do not reboot FIN-SRV-02 until forensics confirms the memory image. Bridge: #inc-contoso-p1.",
    },
    "Priya Raman",
    at(27),
  );

  incident = updateWorkstream(
    incident,
    email,
    { status: "blocked", note: "Waiting on Exchange admin approval to purge 214 messages." },
    "Sam Okafor",
    at(26),
  );
  incident = updateWorkstream(
    incident,
    forensics,
    { status: "in_progress", note: "Memory capture complete on FIN-SRV-02; disk imaging 41 percent." },
    "Lena Fischer",
    at(24),
  );
  incident = updateWorkstream(
    incident,
    comms,
    { status: "done", note: "Client and executive notifications sent; cadence agreed at 30 minutes." },
    "Ravi Menon",
    at(22),
  );

  return incident;
}
