import type { Ioc } from "../data/schema";
import { defangKnownIocs } from "../lib/text";

interface SafeTextProps {
  text: string;
  className?: string;
  /** Preserve line breaks for multi-line free text. */
  multiline?: boolean;
  /** Only explicitly-known malicious indicators are defanged; contacts stay usable. */
  iocs?: readonly Ioc[];
}

/**
 * Renders user-supplied text as text only. Nothing is ever interpreted as HTML
 * or turned into a link; only marked IOCs are defanged.
 */
export default function SafeText({ text, className, multiline = false, iocs = [] }: SafeTextProps) {
  const rendered = iocs.length > 0 ? defangKnownIocs(text, iocs) : text;
  return (
    <span className={[multiline ? "whitespace-pre-wrap break-words" : "break-words", className]
      .filter(Boolean)
      .join(" ")}>
      {rendered}
    </span>
  );
}
