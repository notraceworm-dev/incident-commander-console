/** Helpers for <input type="datetime-local">, which works in the browser's local zone. */

export function isoToLocalInput(iso: string | number | Date): string {
  const date = new Date(typeof iso === "string" ? Date.parse(iso) : iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
}

/** Returns an ISO string, or null for empty/invalid input. */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function defaultDueInput(minutesFromNow = 30): string {
  return isoToLocalInput(Date.now() + minutesFromNow * 60_000);
}
