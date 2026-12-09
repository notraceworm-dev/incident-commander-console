/** Time helpers. All stored timestamps are ISO-8601 UTC; display always carries a zone. */

export const MINUTE_MS = 60_000;
export const HOUR_MS = 3_600_000;

export function toMs(value: string | number | Date): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Human-friendly duration. Under an hour: "14m 03s"; from an hour: "2h 14m";
 * from a day: "1d 4h". Negative durations are prefixed with "-".
 */
export function formatDuration(ms: number): string {
  const negative = ms < 0;
  const total = Math.floor(Math.abs(ms) / 1000);
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  let text: string;
  if (days > 0) text = `${days}d ${hours}h`;
  else if (hours > 0) text = `${hours}h ${pad2(minutes)}m`;
  else if (minutes > 0) text = `${minutes}m ${pad2(seconds)}s`;
  else text = `${seconds}s`;
  return negative ? `-${text}` : text;
}

/** Countdown style "MM:SS" (or "H:MM:SS" past an hour). Negative input shows the absolute value. */
export function formatCountdown(ms: number): string {
  const total = Math.floor(Math.abs(ms) / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

/** Display locale: en-IN gives "IST" for Asia/Kolkata and keeps a 24-hour clock. */
const DISPLAY_LOCALE = "en-IN";

function partsFormatter(timeZone?: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
    ...(timeZone ? { timeZone } : {}),
  });
}

/** e.g. "09 Dec 2026, 14:03 IST" — always includes the zone abbreviation. */
export function formatDateTime(value: string | number | Date, timeZone?: string): string {
  if (typeof value === "string" && Number.isNaN(Date.parse(value))) return "invalid time";
  try {
    return partsFormatter(timeZone).format(new Date(toMs(value)));
  } catch {
    return "invalid time";
  }
}

/** e.g. "14:03 IST" (seconds optional). */
export function formatTime(value: string | number | Date, timeZone?: string, withSeconds = false): string {
  if (typeof value === "string" && Number.isNaN(Date.parse(value))) return "invalid time";
  try {
    const fmt = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
      hour: "2-digit",
      minute: "2-digit",
      ...(withSeconds ? { second: "2-digit" as const } : {}),
      hour12: false,
      timeZoneName: "short",
      ...(timeZone ? { timeZone } : {}),
    });
    return fmt.format(new Date(toMs(value)));
  } catch {
    return "invalid time";
  }
}

/** "UTC", "IST", ... — the zone abbreviation Intl picks for that instant. */
export function zoneName(value: string | number | Date = Date.now(), timeZone?: string): string {
  try {
    const parts = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
      timeZoneName: "short",
      ...(timeZone ? { timeZone } : {}),
    }).formatToParts(new Date(toMs(value)));
    return parts.find((part) => part.type === "timeZoneName")?.value ?? "local";
  } catch {
    return "local";
  }
}

/** Local calendar date for file names: "2026-12-09". */
export function fileDateStamp(value: string | number | Date = Date.now()): string {
  const date = new Date(toMs(value));
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** "2026-12-09 14:03" in the chosen zone — for machine-ish exports where the zone is in a header. */
export function formatExportStamp(value: string | number | Date, timeZone = "UTC"): string {
  if (typeof value === "string" && Number.isNaN(Date.parse(value))) return "invalid";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone,
    }).formatToParts(new Date(toMs(value)));
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
  } catch {
    return "invalid";
  }
}
