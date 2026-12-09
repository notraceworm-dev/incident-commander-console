# BRIEF: P1/P2 Incident Commander Console (SOC Toolkit app 11)

**Slug:** `incident-commander-console` · **Icon:** lucide `RadioTower`

## Purpose
During a major incident the incident commander juggles status, owners, actions, decisions and stakeholder updates, while the clock runs against SLAs. This is a live **war-room page**: one screen showing the incident state, who is doing what, what is due, and when the next update must go out, with ready-to-send updates for each audience.

## 1. Data model (zod)
`MajorIncident`: id, case number, title, client, priority (P1/P2, changeable with a logged reason), status phase (Declared, Investigating, Contained, Eradicating, Recovering, Monitoring, Closed), declared at, incident commander, **bridge details** (call link text, dial-in, chat channel; displayed as text, links only if the user enters them), a summary ("what we know"), current hypothesis, impact statement, and:
- **Roles**: Incident commander, Technical lead, Communications lead, Scribe, Client contact, Legal/Privacy, Executive sponsor, each with person, contact and time assigned.
- **Workstreams**: name (for example Endpoint containment, Identity, Email purge, Forensics, Comms), owner, status (Not started, In progress, Blocked, Done), latest note, updated at.
- **Actions**: title, owner, workstream, priority, due time, status, created/completed times; overdue highlighted.
- **Decisions log**: time, decision, made by, rationale (for example "Approved isolation of FIN-SRV-02").
- **Event log**: an automatic, append-only log of every change (status, priority, role, action and workstream changes, updates sent) with timestamp and author, plus manual entries.
- **Update cadence**: an interval per priority (defaults P1 = 30 min, P2 = 60 min), next update due, updates sent (time, audience, text).
- **SLA clock**: time since declared, and targets for acknowledge, notify the client and the first update, each shown as met/missed/remaining.

## 2. Screens
1. **Incidents list**: active and closed incidents; "Declare incident" (wizard: title, client, priority, IC, first summary) and "Load sample incident".
2. **War room** (main, designed for a large screen and readable from a distance, with a "Presentation mode" toggle that enlarges the key panels):
   - Header: case, title, client, **priority and phase badges**, elapsed time since declared (live), and a big **next update countdown** that turns warning at 5 minutes and bad when overdue, with an optional sound (off by default, Web Audio beep, no external file) and a browser notification when permission is granted.
   - Panels: summary/hypothesis/impact (inline edit); roles; workstreams (status board); actions (sortable, overdue first, quick add, keyboard shortcuts); decisions; the latest log entries.
   - "Change phase" and "Change priority" actions with a reason, logged.
3. **Update composer**: choose the type (Initial notification, Periodic update, Major development, Containment achieved, Resolution / closure) and the audience (**Technical team**, **Management**, **Executive / CISO**, **Client**); the text is generated from the current state (what happened, current status, actions in progress, decisions, next steps, next update time) and editable before "Mark as sent" (which logs it and resets the countdown). Copy as plain text or Markdown.
4. **Timeline/log view**: the full event log, filterable by type, exportable.
5. **Post-incident package**: on Close, generate a summary (key times, duration, decisions, actions, updates sent with times, SLA results) as Markdown and JSON, ready for the RCA.

## 3. Logic in `src/lib/` (tested)
Countdown and cadence (including priority changes mid-incident resetting the cadence), SLA computation, overdue detection, update text generation per type and audience (snapshot tests), and event-log append rules (immutable entries).

## 4. Sample data
A live-looking fictional P1 "Ransomware precursor activity on Contoso Health file servers" with 7 roles, 5 workstreams, 12 actions (some overdue), 4 decisions and 3 updates already sent, with times relative to "now" so the countdowns are meaningful.

## 5. Acceptance checklist
- [ ] Declare wizard; incident list; sample incident with relative times.
- [ ] War room with live elapsed time and next-update countdown (warning/overdue states, optional beep and notification), presentation mode.
- [ ] Roles, workstreams, actions (quick add, overdue first), decisions, inline summary edit, logged phase/priority changes.
- [ ] Update composer: 5 types × 4 audiences generated from live data, editable, mark as sent resets the cadence.
- [ ] Immutable event log with filters and export; post-incident package.
- [ ] STANDARDS.md fully met (theme, privacy, accessibility, tests ≥90 %, README, git, REPORT.md).
