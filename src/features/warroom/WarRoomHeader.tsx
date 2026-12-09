import { BellRing, Presentation, Settings, ShieldAlert } from "lucide-react";
import type { MajorIncident } from "../../data/schema";
import { PhaseBadge, PriorityBadge } from "../../components/Badges";
import { ElapsedTime, NextUpdateCountdown, SlaStrip } from "../../components/TimePanels";
import { formatDateTime } from "../../lib/time";

interface Props {
  incident: MajorIncident;
  now: number;
  presentation: boolean;
  soundOn: boolean;
  permission: NotificationPermission | "unsupported";
  onTogglePresentation: () => void;
  onToggleSound: (value: boolean) => void;
  onRequestNotifications: () => void;
  onPhase: () => void;
  onPriority: () => void;
  onClose: () => void;
  onSettings: () => void;
  onShortcuts: () => void;
  onReopen: () => void;
}

export default function WarRoomHeader({
  incident,
  now,
  presentation,
  soundOn,
  permission,
  onTogglePresentation,
  onToggleSound,
  onRequestNotifications,
  onPhase,
  onPriority,
  onClose,
  onSettings,
  onShortcuts,
  onReopen,
}: Props) {
  return (
    <section className="card mt-4" aria-labelledby="incident-title">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-mono">{incident.caseNumber}</span>
            <PriorityBadge priority={incident.priority} />
            <PhaseBadge phase={incident.phase} />
            <span>
              Client: <strong className="text-fg">{incident.client}</strong>
            </span>
          </div>
          <h1 id="incident-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            {incident.title}
          </h1>
          <p className="mt-1 text-xs text-muted">Declared {formatDateTime(incident.declaredAt)}</p>
        </div>
        <div className="flex flex-wrap items-start gap-8">
          <ElapsedTime incident={incident} now={now} />
          <NextUpdateCountdown incident={incident} now={now} />
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <SlaStrip incident={incident} now={now} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn" onClick={onPhase}>
          Change phase
        </button>
        <button type="button" className="btn" onClick={onPriority}>
          Change priority
        </button>
        {incident.phase === "Closed" ? (
          <button type="button" className="btn" onClick={onReopen}>
            Reopen incident
          </button>
        ) : (
          <button type="button" className="btn btn-danger" onClick={onClose}>
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Close incident
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onSettings} aria-label="Cadence and SLA settings">
          <Settings className="h-4 w-4" aria-hidden="true" />
          Settings
        </button>
        <button
          type="button"
          className={presentation ? "btn btn-primary" : "btn"}
          aria-pressed={presentation}
          onClick={onTogglePresentation}
        >
          <Presentation className="h-4 w-4" aria-hidden="true" />
          Presentation mode
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={soundOn} onChange={(event) => onToggleSound(event.target.checked)} />
            Sound on warning and overdue
          </label>
          {permission === "granted" ? (
            <span className="badge badge-ok">
              <BellRing className="h-3 w-3" aria-hidden="true" />
              Browser alerts on
            </span>
          ) : permission === "default" ? (
            <button type="button" className="btn btn-ghost" onClick={onRequestNotifications}>
              <BellRing className="h-4 w-4" aria-hidden="true" />
              Enable browser alerts
            </button>
          ) : (
            <span className="text-xs text-faint">
              {permission === "denied" ? "Notifications blocked in this browser" : "Notifications unsupported"}
            </span>
          )}
          <button type="button" className="btn btn-ghost text-xs" onClick={onShortcuts}>
            Shortcuts <kbd className="kbd">?</kbd>
          </button>
        </div>
      </div>
    </section>
  );
}
