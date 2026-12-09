import { describe, expect, it } from "vitest";
import {
  defang,
  defangIoc,
  defangKnownIocs,
  isHttpUrl,
  refang,
  sanitizeLine,
  sanitizeText,
  textToMarkdown,
} from "./text";
import { HOSTILE_TEXT } from "../test/fixtures/incident";
import type { Ioc } from "../data/schema";

const IOCS: Ioc[] = [
  { id: "ioc-1", type: "ip", value: "203.0.113.45", note: "" },
  { id: "ioc-2", type: "domain", value: "cdn-sync.example.net", note: "" },
  { id: "ioc-3", type: "url", value: "https://cdn-sync.example.net/update.ps1", note: "" },
  { id: "ioc-4", type: "hash", value: "6f1d2c9b7a4e8f305d6c1b9a2e7f4c8d3a6b1e9f2c5d8a7b4e1f6c3a9d2b5e8f", note: "" },
];

describe("defang", () => {
  it("defangs schemes, domains and IPv4 addresses", () => {
    expect(defang("https://evil.example.com/a?b=1")).toBe("hxxps://evil[.]example[.]com/a?b=1");
    expect(defang("http://203.0.113.9/payload")).toBe("hxxp://203[.]0[.]113[.]9/payload");
  });

  it("is idempotent", () => {
    const once = defang("https://evil.example.com and 10.20.14.77");
    expect(defang(once)).toBe(once);
  });

  it("leaves plain prose alone", () => {
    expect(defang("Isolate FIN-SRV-02 now")).toBe("Isolate FIN-SRV-02 now");
  });

  it("does not defang email local parts but does defang the domain", () => {
    expect(defang("mail alex@example.org")).toBe("mail alex@example[.]org");
  });
});

describe("refang", () => {
  it("round-trips a defanged indicator", () => {
    const real = "https://evil.example.com/x?y=1 and 198.51.100.4";
    expect(refang(defang(real))).toBe(real);
  });

  it("refangs bracketed separators", () => {
    expect(refang("hxxp://user[@]example[.]com[:]8080")).toBe("http://user@example.com:8080");
  });
});

describe("defangKnownIocs", () => {
  it("defangs only marked indicators", () => {
    const text = "Callbacks to 203.0.113.45 and cdn-sync.example.net from 10.20.14.77";
    const result = defangKnownIocs(text, IOCS);
    expect(result).toContain("203[.]0[.]113[.]45");
    expect(result).toContain("cdn-sync[.]example[.]net");
    expect(result).toContain("10.20.14.77");
    expect(result).not.toContain("10[.]20[.]14[.]77");
  });

  it("leaves contact details and bridge links untouched", () => {
    const text = "elena.petrova@example.com · +1-555-0164 · https://meet.example.com/bridge";
    expect(defangKnownIocs(text, IOCS)).toBe(text);
  });

  it("defangs a marked URL as a whole", () => {
    const result = defangKnownIocs("GET https://cdn-sync.example.net/update.ps1", IOCS);
    expect(result).toBe("GET hxxps://cdn-sync[.]example[.]net/update.ps1");
  });

  it("keeps hashes and unmarked values as-is and is idempotent", () => {
    const hash = IOCS[3].value;
    const once = defangKnownIocs(`hash ${hash} and 198.51.100.7`, IOCS);
    expect(once).toContain(hash);
    expect(once).toContain("198.51.100.7");
    expect(defangKnownIocs(once, IOCS)).toBe(once);
  });

  it("formats one IOC", () => {
    expect(defangIoc(IOCS[0])).toBe("203[.]0[.]113[.]45");
    expect(defangIoc(IOCS[3])).toBe(IOCS[3].value);
  });

  it("skips empty IOC values", () => {
    expect(defangKnownIocs("nothing to change", [{ ...IOCS[0], value: "" }])).toBe("nothing to change");
  });
});

describe("sanitizeText", () => {
  it("normalises Windows line endings and strips control characters", () => {
    expect(sanitizeText("a\r\nb\rc\u0000d\u0007")).toBe("a\nb\ncd");
  });

  it("truncates with an ellipsis and survives maxLength 0", () => {
    expect(sanitizeText("abcdef", 4)).toBe("abc…");
    expect(sanitizeText("abcdef", 0)).toBe("");
  });

  it("keeps script tags as literal text", () => {
    expect(sanitizeText(HOSTILE_TEXT[0])).toBe("<script>alert('xss')</script>");
  });
});

describe("sanitizeLine", () => {
  it("collapses whitespace", () => {
    expect(sanitizeLine("  a\n\n b\tc  ")).toBe("a b c");
  });
});

describe("isHttpUrl", () => {
  it("accepts only http and https", () => {
    expect(isHttpUrl("https://meet.example.com/bridge")).toBe(true);
    expect(isHttpUrl("  http://example.com  ")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("example.com")).toBe(false);
    expect(isHttpUrl("")).toBe(false);
  });
});

describe("textToMarkdown", () => {
  it("turns the first content line into a heading", () => {
    expect(textToMarkdown("\n\nINCIDENT UPDATE\nbody")).toBe("## INCIDENT UPDATE\nbody");
  });

  it("returns empty for whitespace-only input", () => {
    expect(textToMarkdown("   \n\n ")).toBe("");
  });
});
