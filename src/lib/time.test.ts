import { describe, expect, it } from "vitest";
import {
  fileDateStamp,
  formatCountdown,
  formatDateTime,
  formatDuration,
  formatExportStamp,
  formatTime,
  nowIso,
  pad2,
  toMs,
  zoneName,
} from "./time";

describe("formatDuration", () => {
  it("formats seconds, minutes, hours and days", () => {
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(45_000)).toBe("45s");
    expect(formatDuration(90_000)).toBe("1m 30s");
    expect(formatDuration(3_900_000)).toBe("1h 05m");
    expect(formatDuration(90_000_000)).toBe("1d 1h");
  });

  it("marks negative durations", () => {
    expect(formatDuration(-90_000)).toBe("-1m 30s");
  });
});

describe("formatCountdown", () => {
  it("formats mm:ss and h:mm:ss", () => {
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(59_000)).toBe("00:59");
    expect(formatCountdown(65_000)).toBe("01:05");
    expect(formatCountdown(3_661_000)).toBe("1:01:01");
  });

  it("shows the absolute value when overdue", () => {
    expect(formatCountdown(-65_000)).toBe("01:05");
  });
});

describe("absolute time formatting", () => {
  it("always includes a zone", () => {
    expect(formatDateTime("2026-12-09T10:00:00.000Z", "UTC")).toContain("UTC");
    expect(formatTime("2026-12-09T10:00:00.000Z", "UTC")).toContain("UTC");
    expect(zoneName("2026-12-09T10:00:00.000Z", "UTC")).toBe("UTC");
  });

  it("formats export stamps in the requested zone", () => {
    expect(formatExportStamp("2026-12-09T10:00:00.000Z", "UTC")).toBe("2026-12-09 10:00:00");
    expect(formatExportStamp("2026-12-09T10:00:00.000Z", "Asia/Kolkata")).toBe("2026-12-09 15:30:00");
  });

  it("falls back cleanly for invalid input", () => {
    expect(formatDateTime("not-a-date", "UTC")).toBe("invalid time");
    expect(formatTime(Number.NaN, "UTC")).toBe("invalid time");
    expect(zoneName(Date.now(), "Not/AZone")).toBe("local");
    expect(formatExportStamp("bad", "UTC")).toBe("invalid");
  });

  it("produces a local file date stamp", () => {
    expect(fileDateStamp(new Date(2026, 11, 9, 23, 30))).toBe("2026-12-09");
    expect(pad2(7)).toBe("07");
  });

  it("parses timestamps and guards invalid ones", () => {
    expect(toMs("2026-12-09T10:00:00.000Z")).toBe(Date.parse("2026-12-09T10:00:00.000Z"));
    expect(toMs("nope")).toBe(0);
    expect(toMs(new Date(1000))).toBe(1000);
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
