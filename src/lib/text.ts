/**
 * Text helpers for hostile input: everything here is display-only, nothing is
 * ever interpreted as HTML.
 */

import type { Ioc } from "../data/schema";

const IPV4 = /\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g;
// Hostname with at least one dot and an alphabetic TLD; deliberately conservative.
const DOMAIN = /\b((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})\b/gi;

/** `https://bad.example.com/x` -> `hxxps://bad[.]example[.]com/x` (idempotent). */
export function defang(input: string): string {
  return input
    .replace(/\bhttps:\/\//gi, "hxxps://")
    .replace(/\bhttp:\/\//gi, "hxxp://")
    .replace(IPV4, "$1[.]$2[.]$3[.]$4")
    .replace(DOMAIN, (match) => match.replaceAll(".", "[.]"));
}

/** Reverse of defang, used when an analyst explicitly wants the real value back. */
export function refang(input: string): string {
  return input
    .replace(/hxxps:\/\//gi, "https://")
    .replace(/hxxp:\/\//gi, "http://")
    .replace(/\[\.\]/g, ".")
    .replace(/\[@\]/g, "@")
    .replace(/\[:\]/g, ":");
}

/** The defanged form of one explicitly-known malicious indicator. Hashes stay as-is. */
export function defangIoc(ioc: Pick<Ioc, "type" | "value">): string {
  return ioc.type === "hash" ? ioc.value : defang(ioc.value);
}

/**
 * Defang only the indicators the analyst marked as malicious. Contacts, bridge
 * details, internal hostnames and RFC 1918 addresses are never touched because
 * they are not on the IOC list.
 */
export function defangKnownIocs(text: string, iocs: readonly Ioc[]): string {
  let result = text;
  const ordered = [...iocs].sort((a, b) => b.value.length - a.value.length);
  for (const ioc of ordered) {
    if (!ioc.value) continue;
    result = result.split(ioc.value).join(defangIoc(ioc));
  }
  return result;
}

/** Strip control characters (keeping tab/newline), normalise CRLF, trim to a length. */
export function sanitizeText(input: string, maxLength = 4000): string {
  if (maxLength <= 0) return "";
  const normalized = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  // eslint-disable-next-line no-control-regex
  const stripped = normalized.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (stripped.length <= maxLength) return stripped;
  return `${stripped.slice(0, Math.max(0, maxLength - 1))}…`;
}

/** Single-line variant for titles, names and table cells. */
export function sanitizeLine(input: string, maxLength = 400): string {
  return sanitizeText(input.replace(/\s+/g, " ").trim(), maxLength);
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Plain text -> Markdown: first line becomes a level-2 heading, paragraphs stay paragraphs. */
export function textToMarkdown(text: string): string {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const firstIndex = lines.findIndex((line) => line.trim().length > 0);
  if (firstIndex === -1) return "";
  const output = [...lines];
  output[firstIndex] = `## ${output[firstIndex].trim()}`;
  return output.join("\n").trim();
}
