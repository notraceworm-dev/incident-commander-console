# Incident Commander Console build report

## What was built

A complete P1/P2 incident commander war-room app for the SOC Toolkit, built with Vite, React, TypeScript (strict), Tailwind CSS v4 and zod, with no runtime network access.

- **Domain model** (`src/data/schema.ts`): incidents, priorities P1/P2, seven phases, seven roles, workstreams, actions, decisions, sent updates, append-only events, cadence and SLA targets, all validated with zod. Times are ISO UTC.
- **Pure logic** (`src/lib/`): duration/countdown formatting with zones, defang/refang, RFC 4180 CSV with formula-injection hardening, cadence and priority-reset maths, SLA computation (met/missed/pending), overdue detection and sorting, immutable event appends, incident operations, audience- and type-specific update generation, and Markdown/JSON/CSV exporters.
- **Incident list and declare wizard**: active/closed tables, a two-step zod-validated wizard, explicit “Load sample incident”, and “Clear all data”.
- **War room**: case/title/client, priority and phase badges, live elapsed time, a large next-update countdown (green/ok, amber at five minutes, red overdue), SLA strip, inline-editable summary/hypothesis/impact, roles, workstream board, sortable actions with overdue-first and quick add, decisions, bridge details, latest event log, logged phase/priority changes, cadence/SLA settings, presentation mode, optional Web Audio beep (off by default) and browser notifications with a permission request.
- **Update composer**: 5 update types × 4 audiences generated from live state, editable, copy as plain text or Markdown, and “Mark as sent” which logs the update and restarts the countdown.
- **Timeline**: append-only log with type filter, search, manual entries, CSV/JSON export and copy.
- **Post-incident package**: unlocked on close, with final summary and Markdown/JSON preview, copy and download, plus reopen.
- **Sample data**: fictional Contoso Health P1 with 7 roles, 5 workstreams, 12 actions (several overdue), 4 decisions, 3 sent updates and relative times.
- **Tests**: 148 Vitest tests (19 files), including unit tests for every exported `src/lib` function, hostile-input fixtures, update-text snapshots for every type and audience, and component tests for every main screen through `App`.
- **Docs and repo**: README, MIT LICENSE, real screenshots in `docs/`, git history, this report.

## Acceptance checklist

Copied from `BRIEF.md` section 5:

- [x] **Declare wizard; incident list; sample incident with relative times.** — Two-step wizard with zod validation; active/closed tables; the sample is loaded only on click and is generated relative to `Date.now()`.
- [x] **War room with live elapsed time and next-update countdown (warning/overdue states, optional beep and notification), presentation mode.** — `useNow` ticks every second; warning at ≤5 minutes, overdue when negative; beep is off by default and uses Web Audio oscillators; notifications request permission and are sent on the overdue transition. Presentation mode enlarges the metrics and content (1.12 zoom plus larger countdown/headings).
- [x] **Roles, workstreams, actions (quick add, overdue first), decisions, inline summary edit, logged phase/priority changes.** — All present; phase and priority require a reason and append events; a priority change resets the cadence anchor.
- [x] **Update composer: 5 types × 4 audiences generated from live data, editable, mark as sent resets the cadence.** — Verified by component tests and unit tests for all 20 combinations; snapshots cover 5 types for technical and 4 audiences for periodic.
- [x] **Immutable event log with filters and export; post-incident package.** — Events are frozen and only appended; timeline filters by type and text; CSV/JSON exports; Markdown/JSON after close.
- [x] **STANDARDS.md fully met (theme, privacy, accessibility, tests ≥90 %, README, git, REPORT.md).** — Theme copied unchanged and imported after Tailwind; no network requests, no HTML injection, defanged display, CSV hardening, localStorage with schemaVersion and clear-all; labelled controls and focus rings; coverage is 100 % lines / 93.55 % branches for `src/lib`; README, LICENSE, git commits and this report exist.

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
      Tests  148 passed (148)
   Duration  10.11s

=== COVERAGE ===
 Test Files  19 passed (19)
      Tests  148 passed (148)
All files         |   99.61 |    93.55 |     100 |     100 |
Statements   : 99.61% ( 521/523 )
Branches     : 93.55% ( 363/388 )
Functions    : 100% ( 111/111 )
Lines        : 100% ( 448/448 )

=== BUILD ===
dist/index.html                   0.63 kB │ gzip:   0.37 kB
dist/assets/index-C2KiucA8.css   19.95 kB │ gzip:   5.19 kB
dist/assets/index-Cz42-O_T.js   418.31 kB │ gzip: 122.06 kB
✓ built in 1.20s
```

Additional checks:

- `npm ci` from a clean directory using `package-lock.json` succeeded with 0 vulnerabilities (clean-install check without deleting the working `node_modules`).
- `npm run preview -- --port 0` was started and the final built page was loaded in headless Chrome: the DOM contained “Incident Commander Console”, “Major incidents”, “No incidents yet” and “Clear all data”, with no uncaught page errors; an earlier interactive run captured page errors as an empty array and rendered the sample war room with an amber countdown and IST-labelled timestamps.
- Screenshots are real captures of the built app: `docs/screenshot.png` (full war room) and `docs/screenshot-presentation.png`.
- Every preview server was stopped. Ports used during the session (57628, 60274, 58075, 57784, 50751, 62306) were checked and no listener remains.

## Known gaps or deviations

- **SLA acknowledgement is derived, not a separate button.** The acknowledge target is met by the first phase change out of Declared or the first update sent, whichever is earliest. This is documented in `src/lib/sla.ts` and unit-tested, but there is no dedicated “Acknowledge incident” action.
- **Sound and notification transitions are not covered by automated tests.** jsdom has no Web Audio or Notification implementation; the code is guarded and the sound is off by default. The permission button and the overdue transition were not exercised in a real browser before the automation harness became unstable under parallel builds.
- **Update-text defanging differs by audience by design.** The Technical team update keeps real hostnames and IP addresses; Management, Executive/CISO and Client updates are defanged. Machine-readable exports (CSV/JSON) always keep real values. This is a deliberate interpretation of the standards, noted in the composer UI.
- **Post-incident Markdown is shown in a `<pre>` block**, not rendered HTML. This avoids any HTML injection path; the file download is the real Markdown artifact.
- **Presentation mode is the same war-room screen enlarged** (bigger countdown, metrics, panel headings and 1.12 zoom), not a separate view.
- **No single-incident delete.** The standards require “Clear all data”, which exists with confirmation; individual incidents are kept to preserve the audit trail.
- **Final browser check used headless Chrome DOM dump.** The interactive browser harness became unresponsive while several SOC apps were being built in parallel; the final bundle was verified with `chrome --headless --dump-dom` (exit 0, expected app text), and screenshots were captured before that harness issue. No page errors were reported in the interactive runs.
- **The sample incident’s SLA targets are all met**, so the sample does not demonstrate a missed target; missed and pending states are covered by unit tests and occur naturally on new or neglected incidents.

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
