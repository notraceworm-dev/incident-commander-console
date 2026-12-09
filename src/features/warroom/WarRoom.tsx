import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { ActionStatus, Bridge, MajorIncident, Phase, Priority } from "../../data/schema";
import { cadenceInfo } from "../../lib/cadence";
import { useAlerts } from "../../hooks/useAlerts";
import { useNow } from "../../hooks/useNow";
import {
  addAction,
  addDecision,
  addIoc,
  addWorkstream,
  changePhase,
  changePriority,
  closeIncident,
  removeIoc,
  reopenIncident,
  setActionStatus,
  updateBridge,
  updateIncidentField,
  updateRole,
  updateSettings,
  updateWorkstream,
  type EditableField,
  type WorkstreamPatch,
} from "../../lib/incidentOps";
import IncidentTabs, { type IncidentSection } from "../IncidentTabs";
import WarRoomHeader from "./WarRoomHeader";
import SummaryPanel from "./SummaryPanel";
import ActionsPanel, { type NewActionInput } from "./ActionsPanel";
import WorkstreamsPanel from "./WorkstreamsPanel";
import { BridgePanel, RolesPanel } from "./PeoplePanels";
import { DecisionsPanel, LatestLogPanel } from "./LogPanels";
import IocsPanel from "./IocsPanel";
import { CloseDialog, PhaseDialog, PriorityDialog } from "./WarRoomDialogs";
import { SettingsDialog, ShortcutsDialog } from "./SettingsDialogs";

interface Props {
  incident: MajorIncident;
  onUpdate: (updater: (incident: MajorIncident) => MajorIncident) => void;
  onNavigate: (section: IncidentSection) => void;
  onBack: () => void;
}

type Dialog = "phase" | "priority" | "close" | "settings" | "shortcuts" | null;

export default function WarRoom({ incident, onUpdate, onNavigate, onBack }: Props) {
  const now = useNow(1000);
  const cadence = cadenceInfo(incident, now);
  const [presentation, setPresentation] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );

  const author = incident.roles.find((role) => role.kind === "incident_commander")?.person || "Incident commander";
  const stamp = () => new Date().toISOString();
  useAlerts(incident, cadence.state, cadence.dueAt, soundOn);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (dialog) return;
      switch (event.key.toLowerCase()) {
        case "a":
          event.preventDefault();
          document.getElementById("action-title")?.focus();
          break;
        case "u":
          onNavigate("composer");
          break;
        case "t":
          onNavigate("timeline");
          break;
        case "p":
          setPresentation((value) => !value);
          break;
        case "?":
          setDialog("shortcuts");
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, onNavigate]);

  const requestNotifications = async () => {
    if (typeof Notification === "undefined") return;
    try {
      setPermission(await Notification.requestPermission());
    } catch {
      setPermission("denied");
    }
  };

  return (
    <div className={presentation ? "warroom presentation" : "warroom"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Incidents
        </button>
        <IncidentTabs incident={incident} current="warroom" onNavigate={onNavigate} />
      </div>

      <div className="warroom-content">
        <WarRoomHeader
          incident={incident}
          now={now}
          presentation={presentation}
          soundOn={soundOn}
          permission={permission}
          onTogglePresentation={() => setPresentation((value) => !value)}
          onToggleSound={setSoundOn}
          onRequestNotifications={requestNotifications}
          onPhase={() => setDialog("phase")}
          onPriority={() => setDialog("priority")}
          onClose={() => setDialog("close")}
          onSettings={() => setDialog("settings")}
          onShortcuts={() => setDialog("shortcuts")}
          onReopen={() => {
            const at = stamp();
            onUpdate((current) => reopenIncident(current, author, at));
          }}
        />

        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <div className="space-y-4 xl:col-span-2">
            <SummaryPanel
              incident={incident}
              onSave={(field: EditableField, value: string) => {
                const at = stamp();
                onUpdate((current) => updateIncidentField(current, field, value, author, at));
              }}
            />
            <WorkstreamsPanel
              incident={incident}
              onUpdate={(workstreamId: string, patch: WorkstreamPatch) => {
                const at = stamp();
                onUpdate((current) => updateWorkstream(current, workstreamId, patch, author, at));
              }}
              onAdd={(input) => {
                const at = stamp();
                onUpdate((current) => addWorkstream(current, input, author, at));
              }}
            />
            <ActionsPanel
              incident={incident}
              now={now}
              onAdd={(input: NewActionInput) => {
                const at = stamp();
                onUpdate((current) => addAction(current, input, author, at));
              }}
              onSetStatus={(actionId: string, status: ActionStatus) => {
                const at = stamp();
                onUpdate((current) => setActionStatus(current, actionId, status, author, at));
              }}
            />
          </div>
          <div className="space-y-4">
            <RolesPanel
              incident={incident}
              onSaveRoles={(changes) => {
                const at = stamp();
                onUpdate((current) =>
                  changes.reduce(
                    (accumulator, change) =>
                      updateRole(accumulator, change.kind, change.person, change.contact, author, at),
                    current,
                  ),
                );
              }}
            />
            <IocsPanel
              incident={incident}
              onAdd={(input) => {
                const at = stamp();
                onUpdate((current) => addIoc(current, input, author, at));
              }}
              onRemove={(iocId) => {
                const at = stamp();
                onUpdate((current) => removeIoc(current, iocId, author, at));
              }}
            />
            <DecisionsPanel
              incident={incident}
              onAdd={(input) => {
                const at = stamp();
                onUpdate((current) => addDecision(current, input, author, at));
              }}
            />
            <BridgePanel
              incident={incident}
              onSave={(bridge: Bridge) => {
                const at = stamp();
                onUpdate((current) => updateBridge(current, bridge, author, at));
              }}
            />
            <LatestLogPanel incident={incident} onOpenTimeline={() => onNavigate("timeline")} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>
            <kbd className="kbd">a</kbd> add action
          </span>
          <span>
            <kbd className="kbd">u</kbd> updates
          </span>
          <span>
            <kbd className="kbd">t</kbd> timeline
          </span>
          <span>
            <kbd className="kbd">p</kbd> presentation
          </span>
          <span className="ml-auto">
            Manual log entry: use the timeline, or the composer to send an update.
          </span>
        </div>
      </div>

      {dialog === "phase" && (
        <PhaseDialog
          incident={incident}
          onClose={() => setDialog(null)}
          onSubmit={(phase: Phase, reason: string) => {
            const at = stamp();
            onUpdate((current) =>
              phase === "Closed" ? closeIncident(current, author, at, reason) : changePhase(current, phase, reason, author, at),
            );
            setDialog(null);
          }}
        />
      )}
      {dialog === "priority" && (
        <PriorityDialog
          incident={incident}
          onClose={() => setDialog(null)}
          onSubmit={(priority: Priority, reason: string) => {
            const at = stamp();
            onUpdate((current) => changePriority(current, priority, reason, author, at));
            setDialog(null);
          }}
        />
      )}
      {dialog === "close" && (
        <CloseDialog
          onClose={() => setDialog(null)}
          onSubmit={(reason: string) => {
            const at = stamp();
            onUpdate((current) => closeIncident(current, author, at, reason));
            setDialog(null);
          }}
        />
      )}
      {dialog === "settings" && (
        <SettingsDialog
          incident={incident}
          onClose={() => setDialog(null)}
          onSubmit={(values) => {
            const at = stamp();
            onUpdate((current) =>
              updateSettings(
                current,
                {
                  cadence: { p1Minutes: values.p1Minutes, p2Minutes: values.p2Minutes },
                  sla: {
                    acknowledgeMinutes: values.acknowledgeMinutes,
                    notifyClientMinutes: values.notifyClientMinutes,
                    firstUpdateMinutes: values.firstUpdateMinutes,
                  },
                },
                author,
                at,
              ),
            );
            setDialog(null);
          }}
        />
      )}
      {dialog === "shortcuts" && <ShortcutsDialog onClose={() => setDialog(null)} />}
    </div>
  );
}
