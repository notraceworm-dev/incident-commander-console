import { describe, expect, it } from "vitest";
import { csvCell, parseCsv, toCsv } from "./csv";

describe("csvCell", () => {
  it("leaves ordinary values untouched", () => {
    expect(csvCell("Isolate FIN-SRV-02")).toBe("Isolate FIN-SRV-02");
    expect(csvCell("")).toBe("");
  });

  it.each(["=1+1", "+SUM(A1)", "-2+3", "@cmd", "\tTabbed"])(
    "neutralises formula injection for %j",
    (value) => {
      expect(csvCell(value)).toBe(`'${value}`);
    },
  );

  it("prefixes and quotes a carriage-return cell", () => {
    expect(csvCell("\rCarriage")).toBe('"\'\rCarriage"');
  });

  it("quotes commas, quotes and newlines per RFC 4180", () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('He said "hi"')).toBe('"He said ""hi"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("both prefixes and quotes when both rules apply", () => {
    expect(csvCell('=HYPERLINK("x","y")')).toBe('"\'=HYPERLINK(""x"",""y"")"');
  });
});

describe("toCsv", () => {
  it("joins rows with CRLF", () => {
    expect(toCsv([["a", "b"], ["c", "d"]])).toBe("a,b\r\nc,d");
  });
});

describe("parseCsv", () => {
  it("round-trips quoted cells including embedded newlines", () => {
    const rows = [
      ["Time (UTC)", "Entry"],
      ["2026-12-09 10:00:00", 'He said "go", then\nleft'],
      ["2026-12-09 10:01:00", "'=not-a-formula"],
    ];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  it("parses a trailing row without newline", () => {
    expect(parseCsv("a,b\nc,d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("returns no rows for an empty string", () => {
    expect(parseCsv("")).toEqual([]);
  });
});
