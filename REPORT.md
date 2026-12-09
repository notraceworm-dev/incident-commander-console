# Incident Commander Console build report

## What was built

A complete P1/P2 incident commander war-room app for the SOC Toolkit, built with Vite, React, TypeScript (strict), Tailwind CSS v4 and zod, with no runtime network access.

- **Domain model** (`src/data/schema.ts`): incidents, priorities P1/P2, seven phases, seven roles, explicitly-marked malicious indicators, workstreams, actions and decision-needed items, decisions, sent updates, append-only events, cadence and SLA targets, all validated with zod. Times are ISO UTC; older stored records gain safe defaults for the newer fields.
- **Pure logic** (`src/lib/`): duration/countdown formatting with zones, IOC-only defanging plus refang, RFC 4180 CSV with formula-injection hardening, cadence and priority-reset maths, SLA computation (met/missed/pending), overdue detection and sorting, immutable event appends, incident operations, audience- and type-specific update generation with absolute times only, and Markdown/JSON/CSV exporters.
- **Incident list and declare wizard**: active/closed tables, a two-step zod-validated wizard, explicit “Load sample incident”, and “Clear all data”.
- **War room**: case/title/client, priority and phase badges, live elapsed time, a large next-update countdown (green/ok, amber at five minutes, red overdue), SLA strip, inline-editable summary/hypothesis/impact, roles, a Known IOCs panel, workstream board, sortable actions with overdue-first and quick add (including Decision needed), decisions, bridge details, latest event log, logged phase/priority changes, cadence/SLA settings, presentation mode, optional Web Audio beep (off by default) and browser notifications with a permission request.
- **Update composer**: 5 update types × 4 audiences generated from live state, editable, copy as plain text or Markdown, and “Mark as sent” which logs the update and restarts the countdown. Technical and management updates put overdue actions first with absolute due times; client updates group them without past target times; executive updates carry a three-sentence situation, business impact, what has been contained, top risks and decisions needed with deadlines.
- **Timeline**: append-only log with type filter, search, manual entries, CSV/JSON export and copy.
- **Post-incident package**: unlocked on close, with final summary, known IOCs and Markdown/JSON preview, copy and download, plus reopen.
- **Sample data**: fictional Contoso Health P1 with 7 roles, 5 workstreams, 12 actions (2 overdue, 4 done, 2 pending executive decisions), 4 decisions, 4 known IOCs, 3 sent updates and relative times.
- **Tests**: 167 Vitest tests (19 files), including unit tests for every exported `src/lib` function, hostile-input fixtures, update-text snapshots for every type and audience, per-audience overdue/contact/IOC assertions, sample consistency checks, and component tests for every main screen through `App`.
- **Docs and repo**: README, MIT LICENSE, real screenshots in `docs/`, git history, this report.

## Supervisor review round 1

Received **NOT ACCEPTED** with all gates passing and six required changes. All six were addressed:

1. **Defanging only malicious indicators.** Added an explicit Known IOCs list (IP, domain, URL, hash, other) to the incident, with add/remove UI, copying the real value and an `ioc_update` event. Display and generated prose now defang only values on that list (`defangKnownIocs`), leaving contact emails, bridge links, internal hostnames and RFC 1918 addresses untouched. Machine-readable CSV/JSON exports stay real. Tests assert a usable `@example.com` contact line in every audience, `10.20.14.77` never defanged, and marked IOCs defanged in prose.
2. **Overdue/past items.** Technical and management updates list overdue actions first as `OVERDUE — … — was due <absolute time>`; client updates group them under “In progress (taking longer than planned)” with no times at all, and the duplicate “Next steps” section is gone. Executive updates never list ordinary action targets. Tests cover each audience at a fixed `now`.
3. **No relative times in updates.** Removed countdown and elapsed-duration text from generated updates; next-update lines use absolute times with zone, and an overdue cadence is described without a countdown. Tests reject `(in …`, `overdue by` and `Elapsed:` in the generated text.
4. **Executive content.** The executive update now contains a 2–3 sentence situation, business impact, what has been contained (completed containment actions with completion times), top risks derived from blocked workstreams/overdue actions/unconfirmed containment, decisions needed from the executive with owner and deadline, and the next update time — no open-action count and no task list. “Decision needed” is now an action type with an owner and deadline; the sample has two.
5. **Sample consistency.** Isolation and privileged-account reset are now Done with completion times after the matching decision/workstream note; two different actions remain genuinely overdue. A sample test fails if any non-done action title appears in a decision, and checks that the “isolated” and “12 privileged accounts reset” notes correspond to Done actions.
6. **Verification.** Lint, typecheck, tests, coverage and build were re-run; the fresh results are in the section below, the new commits are on the current branch, and no server process from this folder remains.

## Acceptance checklist

Copied from `BRIEF.md` section 5:

- [x] **Declare wizard; incident list; sample incident with relative times.** — Two-step wizard with zod validation; active/closed tables; the sample is loaded only on click and is generated relative to `Date.now()`.
- [x] **War room with live elapsed time and next-update countdown (warning/overdue states, optional beep and notification), presentation mode.** — `useNow` ticks every second; warning at ≤5 minutes, overdue when negative; beep is off by default and uses Web Audio oscillators; notifications request permission and are sent on the overdue transition. Presentation mode enlarges the metrics and content (1.12 zoom plus larger countdown/headings).
- [x] **Roles, workstreams, actions (quick add, overdue first), decisions, inline summary edit, logged phase/priority changes.** — All present; phase and priority require a reason and append events; a priority change resets the cadence anchor.
- [x] **Update composer: 5 types × 4 audiences generated from live data, editable, mark as sent resets the cadence.** — Verified by component tests and unit tests for all 20 combinations; snapshots cover 5 types for technical and 4 audiences for periodic.
- [x] **Immutable event log with filters and export; post-incident package.** — Events are frozen and only appended; timeline filters by type and text; CSV/JSON exports; Markdown/JSON after close.
- [x] **STANDARDS.md fully met (theme, privacy, accessibility, tests ≥90 %, README, git, REPORT.md).** — Theme copied unchanged and imported after Tailwind; no network requests, no HTML injection, IOC-only defanging of human-readable prose, CSV hardening, localStorage with schemaVersion and clear-all; labelled controls and focus rings; coverage is 100 % lines / 92.32 % branches for `src/lib`; README, LICENSE, git commits and this report exist.

## Commands and results

Run from the app folder on Node 26.13.1 / npm 11.20.0:

```
=== LINT ===
> eslint .
(no output — 0 errors, 0 warnings, exit code 0)

=== TYPECHECK ===
> tsc -b --noEmit
(no output — exit code 0)

=== TEST ===
 Test Files  19 passed (19)
      Tests  167 passed (167)

=== COVERAGE ===
 Test Files  19 passed (19)
      Tests  167 passed (167)
All files         |   99.66 |    92.32 |     100 |     100 |
Statements   : 99.66% ( 591/593 )
Branches     : 92.32% ( 397/430 )
Functions    : 100% ( 132/132 )
Lines        : 100% ( 505/505 )

=== BUILD ===
dist/index.html                   0.63 kB │ gzip:   0.38 kB
dist/assets/index-ChRFhV9P.css   19.95 kB │ gzip:   5.19 kB
dist/assets/index-Bu7BGSgX.js   426.68 kB │ gzip: 124.27 kB
✓ built in 1.24s
```

Additional checks:

- `npm ci` from a clean directory using `package-lock.json` succeeded with 0 vulnerabilities (clean-install check without deleting the working `node_modules`).
- `npm run preview -- --port 0` served the final bundle on `http://localhost:61779/`. In a real Chromium session at 1440×1000 the incident list rendered empty, “Load sample incident” opened the Contoso P1 war room, the page reported `scrollWidth === clientWidth` (1425), and `window.__errs` stayed empty through load, sample creation and tab switches.
- The executive and client update texts were read back from the live composer: executive sections present, two decisions with IST deadlines, no open-action list; client has one “What happens next” section, the overdue group without past times, a working `elena.petrova@example.com` contact line, defanged `203[.]0[.]113[.]45` and a real `10.20.14.77`.
- Screenshots are real captures of the final build: `docs/screenshot.png` (war room) and `docs/screenshot-presentation.png`.
- Every preview server was stopped; no process from this folder remains (checked with `netstat`/`tasklist` before finishing).

## Known gaps or deviations

- **Technical overdue lines omit the elapsed minutes.** The review’s example was `OVERDUE since 07:50 IST (25 min)`, but requirement 3 forbids relative times in text that may be forwarded. The generator therefore uses `OVERDUE since 09 Dec 2026, 08:00 IST — …` (absolute only) and leaves the minute count to the UI.
- **SLA acknowledgement is derived, not a separate button.** The acknowledge target is met by the first phase change out of Declared or the first update sent, whichever is earliest. This is documented in `src/lib/sla.ts` and unit-tested, but there is no dedicated “Acknowledge incident” action.
- **Sound and notification transitions are not covered by automated tests.** jsdom has no Web Audio or Notification implementation; the code is guarded and the sound is off by default. The permission button and the overdue transition were exercised manually in the browser but are not asserted in CI.
- **Post-incident Markdown is shown in a `<pre>` block**, not rendered HTML. This avoids any HTML injection path; the file download is the real Markdown artifact.
- **Presentation mode is the same war-room screen enlarged** (bigger countdown, metrics, panel headings and 1.12 zoom), not a separate view.
- **No single-incident delete.** The standards require “Clear all data”, which exists with confirmation; individual incidents are kept to preserve the audit trail.
- **The sample incident’s SLA targets are all met**, so the sample does not demonstrate a missed target; missed and pending states are covered by unit tests and occur naturally on new or neglected incidents.
- **IOC values stay real in logs and exports.** Known IOC entries are defanged only in human-readable prose and on screen; the event log, CSV and JSON retain the real values because they are the audit trail/tooling output. The IOC panel offers “Copy value” for the real indicator.

## How to run

```bash
npm install
npm run dev      # dev server (pass --port 0 for a random free port)
npm run build    # type-check + production build in dist/
npm run preview  # serve dist/ (pass --port 0)
npm test
npm run coverage
```

Open the app, click **Load sample incident** to see a live P1, or **Declare incident** to start a real one. Everything is stored in this browser under `incident-commander-console.v1`; use **Clear all data** on the incident list to remove it.
