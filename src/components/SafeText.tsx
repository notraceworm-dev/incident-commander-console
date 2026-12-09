import { defang } from "../lib/text";

interface SafeTextProps {
  text: string;
  className?: string;
  /** Preserve line breaks for multi-line free text. */
  multiline?: boolean;
}

/**
 * Renders user-supplied text as text only. Domains and IPs are defanged for
 * display; nothing is ever interpreted as HTML or turned into a link.
 */
export default function SafeText({ text, className, multiline = false }: SafeTextProps) {
  return (
    <span className={[multiline ? "whitespace-pre-wrap break-words" : "break-words", className]
      .filter(Boolean)
      .join(" ")}>
      {defang(text)}
    </span>
  );
}
