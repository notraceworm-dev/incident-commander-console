# Incident Commander Console

A live war-room page for P1/P2 major incidents, part of the **SOC Toolkit**. During an incident the commander has to hold status, owners, actions, decisions, SLA clocks and stakeholder updates in one place — this app puts them on a single screen, tracks the next update countdown, generates audience-specific updates from the current state, keeps an append-only event log, and produces a Markdown/JSON post-incident package for the RCA. Everything runs in the browser: no accounts, no backend, no network calls.

![War room screenshot](docs/screenshot.png)

## Features

- **Incident list** of active and closed incidents, with a two-step **declare wizard** (title, client, priority, incident commander, then what you know, impact and hypothesis).
- **War room** designed for a large screen: case number, priority and phase badges, live elapsed time and a large next-update countdown that turns amber at five minutes and red when overdue.
- **Presentation mode** enlarges the panels and the key numbers for a room display, and an optional Web Audio beep plus browser notifications on the warning/overdue transitions (off by default, no external sound file).
- **Incident picture** (summary, hypothesis, impact) with inline editing, every save appended to the log.
- **Seven roles** (incident commander, technical lead, communications lead, scribe, client contact, legal/privacy, executive sponsor) with contacts and assignment times.
- **Workstreams** as a four-column status board (not started, in progress, blocked, done) with inline status changes and notes.
- **Actions** with owner, workstream, priority and due time; overdue actions sort first, plus quick add, completion/reopen and keyboard shortcuts (`a`, `u`, `t`, `p`, `?`).
- **Decisions log**, **bridge details** (call link only clickable if you entered an http(s) URL), and the latest event-log entries.
- **Logged phase and priority changes** with a mandatory reason; a priority change restarts the update cadence.
- **Update composer**: five update types × four audiences, generated from live state and fully editable, with copy as plain text or Markdown and “Mark as sent” which logs the update and resets the countdown.
- **SLA clocks** for acknowledge, client notification and first update, each met / missed / pending, measured from declaration.
- **Timeline** view of the full append-only event log, filterable by type and search, with manual entries and CSV/JSON export.
- **Post-incident package** on close: key times, duration, impact, roles, workstreams, decisions, actions, updates sent, SLA results and the full log as Markdown and JSON.
- **Local persistence** under `incident-commander-console.v1` with a schema version and a “Clear all data” action.

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

The dev server prints a local URL (pass `--port 0` if you need a random free port).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check and build to `dist/` (relative base, works from any sub-path) |
| `npm run preview` | Serve the built `dist/` |
| `npm run lint` | ESLint flat config with typescript-eslint and react-hooks |
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm test` | Vitest + Testing Library, 148 tests |
| `npm run coverage` | Vitest coverage; `src/lib` is held to 90 % lines and branches |

## Privacy and security

- **No network requests at runtime.** No analytics, no CDN fonts or scripts, no external APIs, no `fetch`. The “Source” link in the top bar is a deliberate `#` placeholder.
- **No HTML rendering of user input.** `dangerouslySetInnerHTML` is never used; every pasted string is rendered as text.
- **Defanged display.** Domains and IP addresses in human-readable views are shown as `example[.]com` / `10[.]20[.]14[.]77`. Machine-readable outputs (CSV/JSON exports, the CSV log export) keep real values — they are meant for tooling. The bridge call link is the only clickable user-supplied URL, and only when it is an http(s) link the user entered.
- **CSV formula injection** is neutralised: any text cell beginning with `=`, `+`, `-`, `@`, tab or carriage return gets a leading `'`, with RFC 4180 quoting and escaping.
- **Storage** is `localStorage` only, key `incident-commander-console.v1`, wrapped in a `schemaVersion`. Unreadable or unknown-version data is ignored rather than trusted. “Clear all data” removes it.
- **No sample data by default.** Settings and the incident list start empty; the fictional Contoso Health P1 is loaded only when you click “Load sample incident”.

All sample entities are fictional (Contoso Health, `example.com` mailboxes, private IP ranges, `+1-555-01xx` numbers). Hashes and hostnames are invented.

## Testing

- Unit tests for every exported function in `src/lib/` (time, defanging, CSV, cadence, SLA, actions, event immutability, ops, update generation with snapshots for every type and audience, exports).
- Component tests for the incident list and declare wizard, war room, composer, timeline and post-incident package, exercising the real user flows through `App`.
- Realistic fixtures in `src/test/fixtures/` including hostile input samples.

Current coverage of `src/lib`: 100 % lines, 100 % statements, 100 % functions, 93 %+ branches.

## Time zones

All timestamps are stored as ISO-8601 UTC. Every absolute time in the UI is formatted with `Intl.DateTimeFormat` and a short zone name (for example `09 Dec 2026, 14:03 IST`), and exports state the zone — the CSV log uses a `Time (UTC)` column.

## Project structure

```
src/
  lib/           pure logic: time, text/defang, CSV, cadence, SLA, actions,
                 event log, incident operations, update text, exporters
  data/          zod schemas, localStorage, sample incident, form validation
  components/    theme-level UI: top bar, footer, badges, modal, copy, time panels
  features/      incidents (list + wizard), war room, composer, timeline, post-incident
  hooks/         live clock, incident store, alert sounds/notifications
  styles/        soc-theme.css (copied from the toolkit, unchanged)
  test/          setup, app test helpers, fixtures
  utils/         clipboard/download and datetime-local helpers
```

## Licence

MIT — see [LICENSE](LICENSE).
