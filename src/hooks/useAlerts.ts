import { useEffect, useRef } from "react";
import type { MajorIncident } from "../data/schema";
import type { CadenceState } from "../lib/cadence";
import { formatDateTime } from "../lib/time";

function playBeep(count: number): void {
  try {
    const AudioCtor = window.AudioContext;
    if (!AudioCtor) return;
    const context = new AudioCtor();
    if (context.state === "suspended") void context.resume();
    for (let index = 0; index < count; index += 1) {
      const start = context.currentTime + index * 0.4;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = count > 1 ? 620 : 880;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.3);
    }
    window.setTimeout(() => {
      void context.close();
    }, count * 400 + 500);
  } catch {
    // Audio can be blocked by policy; alerts must never break the war room.
  }
}

function notify(incident: MajorIncident, dueAt: string): void {
  try {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    new Notification(`${incident.priority} ${incident.caseNumber}: update overdue`, {
      body: `The scheduled update was due at ${formatDateTime(dueAt)}. Send an update or change the cadence.`,
      tag: `incident-update-${incident.id}`,
    });
  } catch {
    // Notifications are best-effort only.
  }
}

/** Beeps and browser notifications on the warning/overdue transitions. */
export function useAlerts(
  incident: MajorIncident,
  state: CadenceState,
  dueAt: string,
  soundEnabled: boolean,
): void {
  const previous = useRef<CadenceState>(state);

  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before === state) return;

    if (state === "overdue" && before !== "overdue") {
      if (soundEnabled) playBeep(2);
      notify(incident, dueAt);
    } else if (state === "warning" && before === "ok") {
      if (soundEnabled) playBeep(1);
    }
  }, [state, soundEnabled, incident, dueAt]);
}
