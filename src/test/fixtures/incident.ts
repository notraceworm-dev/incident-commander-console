import type { MajorIncident } from "../../data/schema";
import { createSampleIncident } from "../../data/sample";
import { createIncident } from "../../lib/incidentOps";

/** Fixed clock so snapshots and absolute times are deterministic. */
export const FIXED_NOW = Date.parse("2026-12-09T10:00:00.000Z");

export const FIXED_ISO = new Date(FIXED_NOW).toISOString();

/** The full live-looking P1, all times relative to FIXED_NOW. */
export function sampleIncidentFixture(now: number = FIXED_NOW): MajorIncident {
  return createSampleIncident(now);
}

/** A just-declared incident with no updates, used for pending SLA and empty states. */
export function freshIncidentFixture(now: string = FIXED_ISO): MajorIncident {
  return createIncident(
    {
      title: "Suspicious PowerShell on NORTHWIND-DC01",
      client: "Northwind Traders",
      priority: "P2",
      commander: "Alex Chen",
      summary: "Encoded PowerShell was executed on a domain controller by a service account.",
      impact: "Identity services are degraded for the finance department.",
      hypothesis: "A scheduled task is running an unreviewed script.",
      now,
    },
    1,
  );
}

/** Strings an analyst might paste that must never become markup or CSV formulas. */
export const HOSTILE_TEXT = [
  "<script>alert('xss')</script>",
  "=HYPERLINK(\"http://evil.example\",\"click\")",
  "+1-555-0100",
  "-2+3",
  "@SUM(A1:A9)",
  "\tTabbed start",
  "\rCarriage start",
  "https://malware.example/payload.exe",
  "203.0.113.9",
  "line one\nline two\r\nline three",
];
